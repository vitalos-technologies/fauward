/**
 * The phone check without a store: the server that sends a code is rarely the one that checks it. The widget
 * keeps a signed note of the number and a keyed hash of the code, never the code itself, and sends it back
 * with what the customer typed. It is valid for ten minutes.
 */

import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { jwtVerify, SignJWT } from "jose";

const ISSUER = "fauward-widget-phone";

function secret(): string {
  const value = process.env.WIDGET_TOKEN_SECRET;
  if (!value || value.length < 32) throw new Error("WIDGET_TOKEN_SECRET must be set and at least 32 characters");
  return value;
}

const key = () => new TextEncoder().encode(secret());
const hashOf = (phone: string, code: string) => createHmac("sha256", secret()).update(`${ISSUER}:${phone}:${code}`).digest("base64url");

export function newPhoneCode(): string {
  return String(randomInt(100000, 1000000));
}

export async function signPhoneChallenge(phone: string, code: string): Promise<string> {
  return new SignJWT({ phone, code: hashOf(phone, code) })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("10m")
    .setIssuer(ISSUER)
    .sign(key());
}

export type PhoneCheck = "verified" | "wrong-code" | "expired";

/** "expired" also covers a note that is missing, forged or for another number: the answer is a new code. */
export async function checkPhoneCode(challenge: unknown, phone: string, code: string): Promise<PhoneCheck> {
  if (typeof challenge !== "string") return "expired";
  const note = await jwtVerify(challenge, key(), { issuer: ISSUER }).catch(() => null);
  if (!note || note.payload.phone !== phone || typeof note.payload.code !== "string") return "expired";
  const [sent, typed] = [Buffer.from(note.payload.code), Buffer.from(hashOf(phone, code.trim()))];
  return sent.length === typed.length && timingSafeEqual(sent, typed) ? "verified" : "wrong-code";
}
