import assert from "node:assert/strict";
import { assertFilesExist, readText } from "../lib/checkUtils.mjs";
import {
  containsSensitive,
  knownSecretHit,
  redactText,
  sanitizeStatement,
} from "../lib/redact.mjs";
import { KNOWLEDGE_PATHS } from "../lib/knowledge.mjs";

export const qualityChecks = {
  async "knowledge-freshness"(repoRoot, context) {
    assert.ok(
      context?.freshness,
      "standards eval did not compute knowledge freshness",
    );
    assert.equal(
      context.freshness.problems.length,
      0,
      context.freshness.problems.join("\n"),
    );
  },

  async "eval-knowledge-safe"(repoRoot) {
    const files = [
      KNOWLEDGE_PATHS.standards,
      KNOWLEDGE_PATHS.lessons,
      KNOWLEDGE_PATHS.sessions,
      KNOWLEDGE_PATHS.sources,
      KNOWLEDGE_PATHS.digest,
    ];
    assertFilesExist(repoRoot, files, "knowledge files");
    for (const file of files) {
      const text = readText(repoRoot, file);
      assert.ok(
        !knownSecretHit(text),
        `${file} contains a credential, email or token-like string`,
      );
    }

    // Synthetic checks for the redaction helpers (constructed at runtime so
    // this test file itself never contains a secret-shaped literal).
    const fakeAwsKey = ["AKIA", "A".repeat(16)].join("");
    const fakeStripe = ["sk", "test", "x".repeat(24)].join("_");
    const fakeEmail = ["person", "example.test"].join("@");
    const sample = `key ${fakeAwsKey} and ${fakeStripe} from ${fakeEmail}`;
    assert.equal(containsSensitive(sample), true);
    assert.equal(sanitizeStatement(`Use this key ${fakeAwsKey} now`), null);
    assert.equal(sanitizeStatement(`Email me at ${fakeEmail}`), null);
    const redacted = redactText(sample);
    assert.ok(!redacted.includes(fakeAwsKey));
    assert.ok(!redacted.includes(fakeStripe));
    assert.ok(!redacted.includes(fakeEmail));

    const notes = JSON.parse(readText(repoRoot, KNOWLEDGE_PATHS.sessions));
    for (const note of notes.sessions || []) {
      for (const requirement of note.requirements || []) {
        assert.ok(
          !knownSecretHit(requirement),
          `session note ${note.id} contains sensitive text`,
        );
      }
      if (note.outcome) {
        assert.ok(
          !knownSecretHit(note.outcome),
          `session note ${note.id} outcome contains sensitive text`,
        );
      }
    }
  },
};
