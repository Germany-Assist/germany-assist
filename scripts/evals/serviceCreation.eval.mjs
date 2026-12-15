#!/usr/bin/env node
/**
 * Service creation eval gate.
 *
 * Guards the contract behind the provider service wizard:
 *  - one-time services validate packages, sessions and the meeting link only
 *  - course services validate cohorts only
 *  - leftover half-filled data from the other listing type never produces
 *    misleading validation errors
 *  - the client error parser flattens API validation errors into plain lines
 *
 * Runs without a database: it executes the real express-validator rules
 * directly and imports the pure client error helper.
 *
 * Run from the repo root: npm run eval:services
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createRequire } from "node:module";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../..");

// serverConfig reads env at module load; validators only need the hash salt.
process.env.HASH_ID_SALT ||= "A!S@F#G$654321";
process.env.NODE_ENV ||= "test";

const requireFromServer = createRequire(
  path.join(repoRoot, "server/package.json"),
);
const { validationResult } = requireFromServer("express-validator");

const hashIdUtil = (
  await import(
    pathToFileURL(path.join(repoRoot, "server/src/utils/hashId.util.js"))
  )
).default;
const { createServiceValidator } = await import(
  pathToFileURL(
    path.join(repoRoot, "server/src/modules/service/services.validators.js"),
  )
);
const { getErrorDetails, getErrorMessage } = await import(
  pathToFileURL(path.join(repoRoot, "client/src/api/errorMessages.js"))
);

const subcategoryId = hashIdUtil.hashIdEncode(42);
const blankCohort = {
  label: "",
  price: "",
  maxParticipants: 1,
  deadlineDate: "",
  startDate: "",
  endDate: "",
  sessions: [],
};
const blankPackage = { label: "", price: "", deliveryTime: "" };

async function validateRequest(body) {
  const req = { body: { ...body } };
  for (const rule of createServiceValidator) {
    if (rule && typeof rule.run === "function") await rule.run(req);
  }
  return { req, errors: validationResult(req).array() };
}

async function validate(body) {
  return (await validateRequest(body)).errors;
}

const oneTimeBody = (overrides = {}) => ({
  title: "Relocation kickoff call",
  description:
    "A focused relocation kickoff call with a written action plan and follow-up resources for your move to Germany.",
  type: "oneTime",
  subcategoryId,
  deliveryMode: "online",
  status: "review",
  variants: JSON.stringify([
    { label: "Standard call", price: 89, deliveryTime: 3 },
  ]),
  timelines: JSON.stringify([blankCohort]),
  sessions: JSON.stringify([
    { date: "2027-04-10", start: "09:00", end: "10:00" },
  ]),
  meetingLink: "https://meet.example.com/kickoff",
  ...overrides,
});

const courseBody = (overrides = {}) => ({
  title: "German for professionals",
  description:
    "A five-day intensive German course for professionals moving to Germany.",
  type: "timeline",
  subcategoryId,
  deliveryMode: "online",
  status: "draft",
  variants: JSON.stringify([blankPackage]),
  timelines: JSON.stringify([
    {
      label: "Spring 2027 cohort",
      price: 450,
      maxParticipants: 12,
      deadlineDate: "2027-02-20",
      startDate: "2027-03-01",
      endDate: "2027-03-05",
      sessions: [
        { date: "2027-03-01", start: "09:00", end: "13:00" },
        { date: "2027-03-05", start: "10:00", end: "16:00" },
      ],
    },
  ]),
  sessions: JSON.stringify([]),
  meetingLink: "",
  ...overrides,
});

const checks = [];
const check = async (name, fn) => {
  try {
    await fn();
    checks.push({ name, ok: true });
  } catch (error) {
    checks.push({ name, ok: false, error });
  }
};

await check("one-time service ignores leftover blank cohort", async () => {
  const errors = await validate(oneTimeBody());
  assert.deepEqual(errors, []);
});

await check("one-time service reports only package errors", async () => {
  const errors = await validate(
    oneTimeBody({
      variants: JSON.stringify([
        { label: "ab", price: 0, deliveryTime: -1 },
      ]),
    }),
  );
  assert.ok(errors.length >= 3, JSON.stringify(errors));
  assert.ok(
    errors.every((error) => error.path.startsWith("variants[0].")),
    JSON.stringify(errors),
  );
  assert.ok(
    errors.every((error) => !error.path.startsWith("timelines")),
    JSON.stringify(errors),
  );
  const byPath = Object.fromEntries(
    errors.map((error) => [error.path, error.msg]),
  );
  assert.match(byPath["variants[0].label"], /3-100 characters/);
  assert.match(byPath["variants[0].price"], /at least 1/);
  assert.match(byPath["variants[0].deliveryTime"], /0 or more days/);
});

await check("one-time service requires at least one package", async () => {
  const errors = await validate(
    oneTimeBody({ variants: JSON.stringify([]) }),
  );
  assert.ok(
    errors.some((error) => /at least one package/i.test(error.msg)),
    JSON.stringify(errors),
  );
  assert.ok(errors.every((error) => !error.path.startsWith("timelines")));
});

await check("one-time service requires a package name", async () => {
  const errors = await validate(
    oneTimeBody({
      variants: JSON.stringify([
        { label: "   ", price: 89, deliveryTime: 3 },
      ]),
    }),
  );
  const labelErrors = errors.filter(
    (error) => error.path === "variants[0].label",
  );
  assert.equal(labelErrors.length, 1, JSON.stringify(errors));
  assert.match(labelErrors[0].msg, /package name is required/i);
  assert.ok(errors.every((error) => !error.path.startsWith("timelines")));
});

await check(
  "one-time service rejects duplicate package names ignoring case and whitespace",
  async () => {
    const errors = await validate(
      oneTimeBody({
        variants: JSON.stringify([
          { label: "Basic", price: 89, deliveryTime: 3 },
          { label: " basic ", price: 99, deliveryTime: 2 },
        ]),
      }),
    );
    assert.deepEqual(
      errors.map((error) => error.path),
      ["variants[1].label"],
      JSON.stringify(errors),
    );
    assert.match(errors[0].msg, /package names must be unique/i);
  },
);

await check("one-time service accepts unique package names and trims them", async () => {
  const { req, errors } = await validateRequest(
    oneTimeBody({
      variants: JSON.stringify([
        { label: "  Basic  ", price: 89, deliveryTime: 3 },
        { label: "Premium", price: 149, deliveryTime: 1 },
      ]),
    }),
  );
  assert.deepEqual(errors, []);
  assert.deepEqual(
    req.body.variants.map((variant) => variant.label),
    ["Basic", "Premium"],
  );
});

await check("one-time service ignores session calendar and meeting-link fields", async () => {
  const errors = await validate(
    oneTimeBody({
      sessions: JSON.stringify([
        { date: "2027-02-31", start: "09:00", end: "10:00" },
      ]),
      meetingLink: "meet.example.com/room",
    }),
  );
  assert.deepEqual(errors, []);
});

await check("one-time wizard does not render the course session calendar", async () => {
  const stepDetails = fs.readFileSync(
    path.join(
      repoRoot,
      "client/src/features/service/creation/steps/StepDetails.jsx",
    ),
    "utf8",
  );
  const pricingFields = fs.readFileSync(
    path.join(
      repoRoot,
      "client/src/features/service/creation/steps/PricingFields.jsx",
    ),
    "utf8",
  );
  assert.ok(!/SessionCalendar/.test(stepDetails));
  assert.ok(!/meetingLink/.test(stepDetails));
  assert.ok(/<SessionCalendar/.test(pricingFields));
});

await check("service wizard omits pause limit and previews uploaded cover", async () => {
  const stepDetails = fs.readFileSync(
    path.join(
      repoRoot,
      "client/src/features/service/creation/steps/StepDetails.jsx",
    ),
    "utf8",
  );
  const wizard = fs.readFileSync(
    path.join(repoRoot, "client/src/features/service/creation/ServiceWizard.jsx"),
    "utf8",
  );
  const livePreview = fs.readFileSync(
    path.join(
      repoRoot,
      "client/src/features/service/creation/steps/LivePreview.jsx",
    ),
    "utf8",
  );
  assert.ok(!/pauseLimit|limitToPause|service-pause-limit/.test(stepDetails));
  assert.ok(!/limitToPause/.test(wizard));
  assert.ok(/getCoverAsset\(data\.assets\)/.test(livePreview));
  assert.ok(!/serviceProfileImage/.test(livePreview));
});

await check("one-time service ignores leftover duplicate cohorts", async () => {
  const errors = await validate(
    oneTimeBody({
      timelines: JSON.stringify([
        { ...blankCohort, label: "Spring cohort" },
        { ...blankCohort, label: " spring cohort " },
      ]),
    }),
  );
  assert.deepEqual(errors, []);
});

await check("course creation ignores leftover blank package", async () => {
  const errors = await validate(courseBody());
  assert.deepEqual(errors, []);
});

await check(
  "course creation ignores leftover duplicate package names",
  async () => {
    const errors = await validate(
      courseBody({
        variants: JSON.stringify([
          { label: "Basic", price: 89, deliveryTime: 3 },
          { label: " basic ", price: 99, deliveryTime: 2 },
        ]),
      }),
    );
    assert.deepEqual(errors, []);
  },
);

await check("course creation reports only cohort errors", async () => {
  const errors = await validate(
    courseBody({
      timelines: JSON.stringify([
        {
          label: "Spring 2027 cohort",
          price: 450,
          maxParticipants: 12,
          deadlineDate: "2027-02-20",
          startDate: "2027-02-01",
          endDate: "2027-03-05",
          sessions: [],
        },
      ]),
    }),
  );
  assert.ok(
    errors.some((error) => /after the registration deadline/.test(error.msg)),
    JSON.stringify(errors),
  );
  assert.ok(errors.every((error) => !error.path.startsWith("variants")));
});

await check("course date comparisons do not cascade from missing dates", async () => {
  const errors = await validate(courseBody({ timelines: JSON.stringify([blankCohort]) }));
  assert.ok(errors.length > 0, "blank cohort must fail validation");
  assert.ok(
    errors.every(
      (error) =>
        !/after the registration deadline|end date must be after/i.test(
          error.msg,
        ),
    ),
    JSON.stringify(errors),
  );
});

await check("client error parser handles API validation responses", async () => {
  const error = {
    response: {
      status: 422,
      data: {
        success: false,
        message: {
          errors: [
            { path: "variants[0].price", msg: "Package price must be at least 1" },
            { path: "title", msg: "Title must be between 3 and 80 characters" },
          ],
        },
      },
    },
  };
  const details = getErrorDetails(error);
  assert.deepEqual(details, [
    { path: "variants[0].price", msg: "Package price must be at least 1" },
    { path: "title", msg: "Title must be between 3 and 80 characters" },
  ]);
  assert.equal(
    getErrorMessage(error),
    "Package price must be at least 1\nTitle must be between 3 and 80 characters",
  );
  assert.equal(
    getErrorMessage({ response: { data: { message: { errors: [] } } } }),
    "Operation Failed",
  );
  assert.equal(
    getErrorMessage({ response: { data: { message: { errors: [] } } } }, "Fallback"),
    "Fallback",
  );
});

const failures = checks.filter((entry) => !entry.ok);
for (const entry of checks) {
  console.log(`${entry.ok ? "PASS" : "FAIL"}  ${entry.name}`);
  if (!entry.ok) console.error(entry.error?.stack || entry.error);
}

if (failures.length > 0) {
  console.error(
    `\nService creation eval failed: ${failures.length} of ${checks.length} check(s) failed.`,
  );
  process.exit(1);
}

console.log(
  `Service creation eval passed: ${checks.length} check(s) verified.`,
);
