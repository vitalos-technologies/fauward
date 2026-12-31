/**
 * POST /api/widget/phone/verify
 * Verifies the OTP sent to a phone number.
 *
 * Body: { phone: string; code: string; challenge: string } (`challenge` from phone/send)
 * Required header: Authorization: Bearer <widget-jwt>
 */

import { NextRequest, NextResponse } from "next/server";
import { verifyWidgetToken } from "@/lib/widgetToken";
import { checkPhoneCode } from "@/lib/phoneChallenge";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const rawToken = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!rawToken) {
    return NextResponse.json({ error: "Missing widget token" }, { status: 401 });
  }

  try {
    await verifyWidgetToken(rawToken);
  } catch {
    return NextResponse.json({ error: "Invalid or expired widget token" }, { status: 401 });
  }

  const { phone, code, challenge } = await req.json().catch(() => ({}));
  if (!phone || typeof phone !== "string" || !code) {
    return NextResponse.json({ error: "Missing phone or code" }, { status: 400 });
  }

  const result = await checkPhoneCode(challenge, phone, String(code));
  if (result === "expired") {
    return NextResponse.json({ error: "This code has expired. Request a new code." }, { status: 400 });
  }
  if (result === "wrong-code") {
    return NextResponse.json({ verified: false, error: "Incorrect code" }, { status: 400 });
  }
  return NextResponse.json({ verified: true });
}
