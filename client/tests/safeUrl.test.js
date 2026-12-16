import test from "node:test";
import assert from "node:assert/strict";
import {
  isExternalHttpUrl,
  safeExternalHttpUrl,
  safeInternalPath,
  safeNotificationUrl,
  safeReturnTo,
} from "../src/utils/safeUrl.js";

const origin = { origin: "https://germany-assist.test" };

test("safeInternalPath keeps normal in-app paths with search and hash", () => {
  assert.equal(
    safeInternalPath("/dashboard/orders/123?tab=open#details", origin),
    "/dashboard/orders/123?tab=open#details",
  );
  assert.equal(safeInternalPath("/onboarding", origin), "/onboarding");
  assert.equal(
    safeInternalPath(" /service/abc?x=1 ", origin),
    "/service/abc?x=1",
  );
});

test("safeInternalPath rejects non-strings and empty values", () => {
  for (const value of [null, undefined, 0, 123, {}, [], true]) {
    assert.equal(safeInternalPath(value, origin), null);
  }
  assert.equal(safeInternalPath("", origin), null);
  assert.equal(safeInternalPath("   ", origin), null);
});

test("safeInternalPath rejects protocol-relative and scheme URLs", () => {
  const vectors = [
    "//evil.example",
    "///evil.example/path",
    "//evil.example?next=/dashboard",
    "https://evil.example",
    "http://evil.example/path",
    "HTTPS://EVIL.EXAMPLE",
    "javascript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "vbscript:msgbox(1)",
    "ftp://evil.example/file",
    "mailto:attacker@evil.example",
    "file:///etc/passwd",
  ];
  for (const value of vectors) {
    assert.equal(safeInternalPath(value, origin), null, value);
  }
});

test("safeInternalPath rejects raw backslashes and backslash lookalikes", () => {
  const vectors = [
    "/\\evil.example",
    "/\\\\evil.example",
    "/dashboard\\evil.example",
    "\\/evil.example",
    "/\u2216evil.example",
    "/\uFF3Cevil.example",
  ];
  for (const value of vectors) {
    assert.equal(safeInternalPath(value, origin), null, value);
  }
});

test("safeInternalPath rejects single and multiply encoded backslashes", () => {
  const vectors = [
    "/%5Cevil.example",
    "/%5cevil.example",
    "/%255Cevil.example",
    "/%255cevil.example",
    "/%5c/%5cevil.example",
    "/dashboard%5Cevil.example",
  ];
  for (const value of vectors) {
    assert.equal(safeInternalPath(value, origin), null, value);
  }
});

test("safeInternalPath rejects control characters and encoded controls", () => {
  const vectors = [
    "/dashboard\torder",
    "/\t/evil.example",
    "/\n/evil.example",
    "/\r/evil.example",
    "/dashboard\r\nX-Injected: 1",
    "/dashboard\u0000",
    "/dashboard\u001f",
    "/dashboard\u007f",
    "/dashboard\u0085",
    "/%0a/evil.example",
    "/%0d/evil.example",
    "%00//evil.example",
  ];
  for (const value of vectors) {
    assert.equal(safeInternalPath(value, origin), null, value);
  }
});

test("safeInternalPath fails closed without a valid http(s) origin", () => {
  assert.equal(safeInternalPath("/dashboard"), null);
  assert.equal(safeInternalPath("/dashboard", { origin: "" }), null);
  assert.equal(
    safeInternalPath("/dashboard", { origin: "javascript:alert(1)" }),
    null,
  );
  assert.equal(
    safeInternalPath("/dashboard", { origin: "not a url" }),
    null,
  );
});

test("safeReturnTo accepts app routes and rejects auth loops", () => {
  assert.equal(
    safeReturnTo("/dashboard/orders/abc?tab=chat#top", origin),
    "/dashboard/orders/abc?tab=chat#top",
  );
  assert.equal(safeReturnTo("/", origin), "/");
  const blocked = [
    "/signin",
    "/signin?next=/dashboard",
    "/signin/anything",
    "/signup",
    "/signup/provider",
    "/forgot-password",
    "/reset-password",
    "/logout",
  ];
  for (const value of blocked) {
    assert.equal(safeReturnTo(value, origin), null, value);
  }
  assert.equal(safeReturnTo("/signin-help", origin), "/signin-help");
});

test("safeReturnTo rejects open-redirect vectors", () => {
  const vectors = [
    "//evil.example",
    "/\\evil.example",
    "/%5Cevil.example",
    "/%255Cevil.example",
    "https://evil.example",
    "javascript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "/\t/evil.example",
    "/dashboard\nLocation: https://evil.example",
  ];
  for (const value of vectors) {
    assert.equal(safeReturnTo(value, origin), null, value);
  }
});

test("safeReturnTo reads the default origin from window.location", () => {
  const previousWindow = globalThis.window;
  globalThis.window = {
    location: { origin: "https://germany-assist.com" },
  };
  try {
    assert.equal(
      safeReturnTo("/dashboard/orders/42?tab=details"),
      "/dashboard/orders/42?tab=details",
    );
    assert.equal(safeReturnTo("//evil.example"), null);
  } finally {
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  }
});

test("external notification URLs only allow clean http(s) URLs", () => {
  assert.equal(
    safeExternalHttpUrl("https://example.com/help?q=1#top"),
    "https://example.com/help?q=1#top",
  );
  assert.equal(safeExternalHttpUrl("http://example.com"), "http://example.com/");
  for (const value of [
    "//evil.example",
    "/dashboard",
    "javascript:alert(1)",
    "data:text/html,<script>",
    "https://user:pass@example.com",
    "https://example.com/\\evil",
    "https://example.com/%5cevil",
    "https://example.com/\n",
    "",
    null,
    42,
  ]) {
    assert.equal(safeExternalHttpUrl(value), null, String(value));
  }
});

test("notification links support safe internal paths or external http(s)", () => {
  assert.equal(
    safeNotificationUrl("/dashboard/notifications", origin),
    "/dashboard/notifications",
  );
  assert.equal(
    safeNotificationUrl("https://example.com/help", origin),
    "https://example.com/help",
  );
  for (const value of [
    "//evil.example",
    "/\\evil.example",
    "/%5Cevil.example",
    "javascript:alert(1)",
    "data:text/plain,hello",
  ]) {
    assert.equal(safeNotificationUrl(value, origin), null, value);
  }
  assert.equal(isExternalHttpUrl("https://example.com/help"), true);
  assert.equal(isExternalHttpUrl("/dashboard/notifications"), false);
  assert.equal(isExternalHttpUrl("javascript:alert(1)"), false);
});
