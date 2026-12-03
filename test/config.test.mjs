import assert from "node:assert/strict";
import test from "node:test";

import { DEFAULTS, globToRegExp, isValidTarget, normaliseUrl, resolveTarget, shortUrl } from "../src/shared/config.js";

test("globToRegExp handles * and ?", () => {
  assert.ok(globToRegExp("*serp*").test("chrome-extension://abc/serp.html"));
  assert.ok(!globToRegExp("*serp*").test("chrome://newtab/"));
  assert.ok(globToRegExp("http://localhost:*").test("http://localhost:3003/"));
  assert.ok(!globToRegExp("http://localhost:*").test("https://example.com/"));
  assert.ok(globToRegExp("a?c").test("abc"));
  assert.ok(!globToRegExp("a?c").test("abbbc"));
});

test("resolveTarget prefers the first matching rule", () => {
  const config = {
    ...DEFAULTS,
    target: "http://default/",
    rules: [
      { pattern: "*eslint*", target: "http://lint/", mode: "open-new" },
      { pattern: "*newtab*", target: "http://second/", mode: "keep" },
    ],
  };
  const hit = resolveTarget(config, ["chrome-extension://x/eslint.html"]);
  assert.equal(hit.target, "http://lint/");
  assert.equal(hit.mode, "open-new");
  assert.equal(hit.matchedRule, "*eslint*");
});

test("resolveTarget falls back to the global settings", () => {
  const config = { ...DEFAULTS, target: "http://default/", rules: [{ pattern: "*nope*", target: "http://x/" }] };
  const hit = resolveTarget(config, ["chrome://newtab/"]);
  assert.equal(hit.target, "http://default/");
  assert.equal(hit.mode, "replace");
  assert.equal(hit.matchedRule, null);
});

test("resolveTarget ignores a legacy global mode", () => {
  const config = { ...DEFAULTS, target: "http://default/", mode: "keep" };
  assert.equal(resolveTarget(config, []).mode, "replace");
});

test("resolveTarget skips malformed rules", () => {
  const config = { ...DEFAULTS, target: "http://default/", rules: [{ pattern: null }, null] };
  assert.equal(resolveTarget(config, ["a"]).target, "http://default/");
});

test("normaliseUrl adds a scheme but leaves special pages alone", () => {
  assert.equal(normaliseUrl(" localhost:3003 "), "http://localhost:3003");
  assert.equal(normaliseUrl("https://example.com/x"), "https://example.com/x");
  assert.equal(normaliseUrl("chrome://newtab"), "chrome://newtab");
  assert.equal(normaliseUrl("//example.com/x"), "https://example.com/x");
  assert.equal(normaliseUrl(""), "");
});

test("shortUrl strips protocol and www", () => {
  assert.equal(shortUrl("https://www.example.com/"), "example.com");
  assert.equal(shortUrl("http://localhost:3003/#/home"), "localhost:3003");
});

test("isValidTarget rejects normalised typos but accepts real targets", () => {
  // normaliseUrl happily prefixes these; isValidTarget is what stops them being saved.
  assert.equal(isValidTarget(normaliseUrl("localh ost")), false);
  assert.equal(isValidTarget(normaliseUrl("http://")), false);
  assert.equal(isValidTarget(""), false);
  assert.equal(isValidTarget(normaliseUrl("localhost:3003")), true);
  assert.equal(isValidTarget("https://example.com/x"), true);
  assert.equal(isValidTarget("chrome://newtab"), true);
  assert.equal(isValidTarget("ftp://example.com"), false);
});

test("isValidTarget rejects hosts with spaces or junk, keeps real ones", () => {
  // Chrome percent-encodes spaces into the hostname instead of rejecting them, so the
  // space check cannot rely on `new URL()` throwing.
  assert.equal(isValidTarget("http://not a url/"), false);
  assert.equal(isValidTarget("http://my%20app.local/"), false);
  assert.equal(isValidTarget(normaliseUrl("myapp.local:8080")), true);
  assert.equal(isValidTarget("http://127.0.0.1:3003/"), true);
  assert.equal(isValidTarget("https://[::1]:8443/"), true);
  assert.equal(isValidTarget("chrome://newtab"), true);
});
