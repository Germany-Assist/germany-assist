import test from "node:test";
import assert from "node:assert/strict";
import { maskContactInfo } from "../../src/utils/contactMask.util.js";

test("masks email addresses", () => {
  const result = maskContactInfo("write me at jane.doe@example.com please");
  assert.match(result.text, /\[email hidden\]/);
  assert.equal(result.masked, true);
});

test("masks phone numbers with country codes", () => {
  const result = maskContactInfo("call +49 170 1234567 tomorrow");
  assert.match(result.text, /\[phone hidden\]/);
});

test("masks external links and bare domains", () => {
  assert.match(
    maskContactInfo("see https://wa.me/491701234567").text,
    /\[link removed\]/,
  );
  assert.match(maskContactInfo("my site is example.com/portfolio").text, /\[link removed\]/);
});

test("masks obfuscated emails", () => {
  const result = maskContactInfo("jane (at) gmail dot com");
  assert.match(result.text, /\[email hidden\]/);
});

test("keeps prices, dates and normal prose intact", () => {
  const input = "The course costs 1.200,00 EUR and starts on 2026-12-09.";
  const result = maskContactInfo(input);
  assert.equal(result.text, input);
  assert.equal(result.masked, false);
});
