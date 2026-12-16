import { test } from "node:test";
import assert from "node:assert/strict";

import {
  assertServiceReadyForApproval,
  evaluateListingQuality,
  getApprovalProblems,
  isServiceCoverImage,
} from "../../src/modules/service/serviceApproval.validation.js";
import { AppError } from "../../src/utils/error.class.js";

const validService = (overrides = {}) => ({
  title: "Visa consultation for students",
  description:
    "A focused consultation covering the visa documents, appointment booking and next steps for your student application.",
  assets: [
    {
      mediaType: "image",
      url: "https://example.com/cover.webp",
      key: "serviceGallery/cover.webp",
      thumb: false,
    },
  ],
  ...overrides,
});

test("accepts a listing with a cover image and clear title and description", () => {
  const service = validService();
  assert.deepEqual(getApprovalProblems(service), []);
  assert.equal(evaluateListingQuality(service).ok, true);
  assert.doesNotThrow(() => assertServiceReadyForApproval(service));
});

test("requires an image cover and ignores videos and thumbnails", () => {
  assert.equal(isServiceCoverImage({ mediaType: "image", thumb: false }), true);
  assert.equal(isServiceCoverImage({ mediaType: "image", thumb: true }), false);
  assert.equal(
    isServiceCoverImage({ mediaType: "video", key: "video/clip.mp4" }),
    false,
  );

  for (const assets of [
    [],
    undefined,
    [{ mediaType: "video", url: "https://example.com/intro.mp4", thumb: false }],
    [{ mediaType: "image", url: "https://example.com/thumb.webp", thumb: true }],
  ]) {
    const service = validService({ assets });
    assert.throws(
      () => assertServiceReadyForApproval(service),
      (error) =>
        error instanceof AppError &&
        error.httpCode === 422 &&
        /cover image is required/i.test(error.publicMessage),
    );
  }
});

test("rejects placeholder and repeated low-quality content", () => {
  const badDescriptions = [
    "SDSDSDSDSDSDSDSDSDSDSDSDSDSDSDSDSDSDSD",
    "abcdeabcdeabcdeabcdeabcdeabcde",
    "fdfdfdfdfdfdfdfdfdfdfdfdfdfdfdfdfd",
    "Lorem ipsum dolor sit amet consectetur adipiscing elit",
    "aaaaaaaaaaaaaaaaaaaaaaaaaaaa",
    "This is a test service description for the listing",
    "short text",
  ];
  for (const description of badDescriptions) {
    const result = evaluateListingQuality({
      title: "Visa consultation",
      description,
    });
    assert.equal(result.ok, false, `expected rejection: ${description}`);
    assert.equal(result.descriptionOk, false);
  }

  for (const title of ["Test", "SDSDSDSDSDSDS", "asdf", "Lorem ipsum"]) {
    const result = evaluateListingQuality({
      title,
      description: validService().description,
    });
    assert.equal(result.ok, false, `expected title rejection: ${title}`);
    assert.equal(result.titleOk, false);
  }
});

test("combines missing cover and content problems in a 422 error", () => {
  const problems = getApprovalProblems(
    validService({ assets: [], description: "SDSDSDSDSDSDSDSDSDSDSDS" }),
  );
  assert.equal(problems.length, 2);

  assert.throws(
    () =>
      assertServiceReadyForApproval(
        validService({ assets: [], description: "SDSDSDSDSDSDSDSDSDSDSDS" }),
      ),
    (error) =>
      error instanceof AppError &&
      error.httpCode === 422 &&
      /cover image/i.test(error.publicMessage) &&
      /placeholder or repeated text/i.test(error.publicMessage),
  );
});
