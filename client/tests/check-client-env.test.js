import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  collectViteEnvEntries,
  parseEnvFile,
  runPrebuild,
  scanBuildOutput,
  scanEnvEntries,
} from "../scripts/check-client-env.mjs";

function tempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "ga-client-env-guard-"));
}

test("secret-like VITE_ names are rejected", () => {
  const names = [
    "VITE_STRIPE_SK",
    "VITE_API_SECRET",
    "VITE_PRIVATE_KEY",
    "VITE_AUTH_TOKEN",
    "VITE_DB_PASSWORD",
    "VITE_SERVICE_ROLE_KEY",
  ];
  for (const name of names) {
    const problems = scanEnvEntries([
      { name, value: "placeholder", source: "process env" },
    ]);
    assert.equal(problems.length, 1, name);
    assert.match(problems[0], new RegExp(name));
  }
});

test("public VITE_ variables pass with safe publishable values", () => {
  const problems = scanEnvEntries([
    { name: "VITE_NODE_ENV", value: "production", source: "process env" },
    {
      name: "VITE_STRIPE_PUBLISHABLE_KEY",
      value: "pk_test_1234567890",
      source: "process env",
    },
    {
      name: "VITE_GOOGLE_CLIENT_ID",
      value: "123.apps.googleusercontent.com",
      source: "process env",
    },
    { name: "VITE_SOCKET_PATH", value: "/socket.io", source: "process env" },
    { name: "STRIPE_SK", value: "sk_live_ignored", source: "process env" },
  ]);
  assert.deepEqual(problems, []);
});

test("secret-like values are rejected even under public names", () => {
  const problems = scanEnvEntries([
    {
      name: "VITE_STRIPE_PUBLISHABLE_KEY",
      value: "sk_live_abcdef123456",
      source: "process env",
    },
    {
      name: "VITE_GOOGLE_CLIENT_ID",
      value: ["-----BEGIN", "PRIVATE KEY-----"].join(" "),
      source: "process env",
    },
  ]);
  assert.equal(problems.length, 2);
  assert.ok(problems.every((problem) => !problem.includes("abcdef123456")));
});

test("env file parsing only exposes VITE_ entries", () => {
  const entries = parseEnvFile(`
    # comment
    export VITE_NODE_ENV = "staging"
    VITE_GOOGLE_CLIENT_ID='abc.apps.googleusercontent.com'
    STRIPE_SK=sk_live_should_not_be_exposed
    not a valid line
  `);
  assert.deepEqual(
    entries.map(({ name, value }) => ({ name, value })),
    [
      { name: "VITE_NODE_ENV", value: "staging" },
      { name: "VITE_GOOGLE_CLIENT_ID", value: "abc.apps.googleusercontent.com" },
    ],
  );
});

test("collectViteEnvEntries merges process env and client env files", () => {
  const rootDir = tempDir();
  fs.writeFileSync(
    path.join(rootDir, ".env.local"),
    "VITE_STRIPE_SK=placeholder\nVITE_SOCKET_PATH=/socket.io\n",
  );
  try {
    const entries = collectViteEnvEntries({
      rootDir,
      env: {
        VITE_NODE_ENV: "production",
        DATABASE_PASSWORD: "ignored",
      },
    });
    const names = entries.map((entry) => entry.name).sort();
    assert.deepEqual(names, [
      "VITE_NODE_ENV",
      "VITE_SOCKET_PATH",
      "VITE_STRIPE_SK",
    ]);
    const problems = scanEnvEntries(entries);
    assert.equal(problems.length, 1);
    assert.match(problems[0], /VITE_STRIPE_SK/);
  } finally {
    fs.rmSync(rootDir, { recursive: true, force: true });
  }
});

test("runPrebuild fails on VITE_STRIPE_SK in the build environment", () => {
  const rootDir = tempDir();
  try {
    const good = runPrebuild({
      rootDir,
      env: {
        VITE_NODE_ENV: "production",
        VITE_STRIPE_PUBLISHABLE_KEY: "pk_live_123456",
      },
    });
    assert.deepEqual(good, []);
    const bad = runPrebuild({
      rootDir,
      env: { VITE_STRIPE_SK: "sk_live_123456" },
    });
    assert.ok(bad.some((problem) => /VITE_STRIPE_SK/.test(problem)));
    assert.ok(bad.some((problem) => /Stripe secret key/.test(problem)));
  } finally {
    fs.rmSync(rootDir, { recursive: true, force: true });
  }
});

test("scanBuildOutput rejects secret patterns and env files in the bundle", () => {
  const outDir = tempDir();
  try {
    fs.mkdirSync(path.join(outDir, "assets"));
    fs.writeFileSync(
      path.join(outDir, "assets", "app.js"),
      'const k="pk_live_public"; const s="sk_test_leaked123";',
    );
    fs.writeFileSync(path.join(outDir, ".env.production"), "VITE=x\n");
    const problems = scanBuildOutput(outDir);
    assert.equal(problems.length, 2);
    assert.ok(problems.some((problem) => problem.includes("Stripe secret key")));
    assert.ok(problems.some((problem) => problem.includes(".env.production")));
    assert.ok(problems.every((problem) => !problem.includes("leaked123")));
  } finally {
    fs.rmSync(outDir, { recursive: true, force: true });
  }
});

test("scanBuildOutput passes a clean bundle and fails when output is missing", () => {
  const outDir = tempDir();
  try {
    fs.writeFileSync(
      path.join(outDir, "app.js"),
      'const key="pk_live_public"; const env="production";',
    );
    assert.deepEqual(scanBuildOutput(outDir), []);
    const missing = path.join(outDir, "does-not-exist");
    assert.equal(scanBuildOutput(missing).length, 1);
  } finally {
    fs.rmSync(outDir, { recursive: true, force: true });
  }
});
