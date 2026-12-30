import assert from "node:assert/strict";
import crypto from "node:crypto";
import test from "node:test";
import { assertSecurityConfiguration, signingKey, validHmac } from "../src/security/secrets";

test("payment signatures require a valid HMAC", () => {
  const secret = "test-only-secret";
  const message = "order|payment";
  const signature = crypto.createHmac("sha256", secret).update(message).digest("hex");
  assert.equal(validHmac(secret, message, signature), true);
  assert.equal(validHmac(secret, "different", signature), false);
  assert.equal(validHmac(secret, message, "invalid"), false);
  assert.equal(validHmac(secret, message, undefined), false);
});

test("staff and customer sessions use separate signing keys", () => {
  assert.notEqual(signingKey("staff"), signingKey("customer"));
});

test("production rejects missing or reused secrets", () => {
  const saved = { NODE_ENV: process.env.NODE_ENV, JWT_SECRET: process.env.JWT_SECRET, OTP_HMAC_SECRET: process.env.OTP_HMAC_SECRET };
  try {
    process.env.NODE_ENV = "production";
    delete process.env.JWT_SECRET;
    delete process.env.OTP_HMAC_SECRET;
    assert.throws(assertSecurityConfiguration);
    process.env.JWT_SECRET = "a".repeat(32);
    process.env.OTP_HMAC_SECRET = "a".repeat(32);
    assert.throws(assertSecurityConfiguration);
    process.env.OTP_HMAC_SECRET = "b".repeat(32);
    assert.doesNotThrow(assertSecurityConfiguration);
  } finally {
    for (const [name, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  }
});
