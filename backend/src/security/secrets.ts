import crypto from "node:crypto";

const developmentKey = crypto.randomBytes(32).toString("hex");

export function assertSecurityConfiguration() {
  if (process.env.NODE_ENV !== "production") return;
  for (const name of ["JWT_SECRET", "OTP_HMAC_SECRET"]) {
    const value = process.env[name];
    if (!value || value.length < 32) {
      throw new Error(`${name} must contain at least 32 characters in production.`);
    }
  }
  if (process.env.JWT_SECRET === process.env.OTP_HMAC_SECRET) {
    throw new Error("JWT_SECRET and OTP_HMAC_SECRET must be different.");
  }
}

export function signingKey(purpose: "staff" | "customer"): string {
  const key = process.env.JWT_SECRET || developmentKey;
  return crypto.createHmac("sha256", key).update(`porunai:${purpose}`).digest("hex");
}

export function otpKey(): string {
  return process.env.OTP_HMAC_SECRET || developmentKey;
}

export function validHmac(secret: string, message: string | Buffer, signature: unknown): boolean {
  if (typeof signature !== "string" || !/^[a-f0-9]{64}$/i.test(signature)) return false;
  const expected = crypto.createHmac("sha256", secret).update(message).digest();
  return crypto.timingSafeEqual(expected, Buffer.from(signature, "hex"));
}
