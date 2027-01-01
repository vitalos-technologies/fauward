import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { POST as send } from "../app/api/widget/phone/send/route";
import { POST as verify } from "../app/api/widget/phone/verify/route";
import { checkPhoneCode, newPhoneCode, signPhoneChallenge } from "../lib/phoneChallenge";
import { signWidgetToken } from "../lib/widgetToken";

const PHONE = "+447700900123";

describe("the phone check", () => {
  beforeEach(() => {
    vi.stubEnv("WIDGET_TOKEN_SECRET", "a-test-secret-that-is-long-enough-123");
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it("makes six-digit codes", () => {
    for (let i = 0; i < 50; i += 1) expect(newPhoneCode()).toMatch(/^[1-9]\d{5}$/);
  });

  it("accepts the code that was sent, for the number it was sent to", async () => {
    const note = await signPhoneChallenge(PHONE, "482913");
    expect(await checkPhoneCode(note, PHONE, " 482913 ")).toBe("verified");
    expect(await checkPhoneCode(note, PHONE, "482914")).toBe("wrong-code");
    expect(await checkPhoneCode(note, "+447700900124", "482913")).toBe("expired");
  });

  it("never shows the code in the note", async () => {
    const note = await signPhoneChallenge(PHONE, "482913");
    expect(Buffer.from(note.split(".")[1], "base64url").toString()).not.toContain("482913");
  });

  it("refuses a note that is missing, changed, ten minutes old or a widget token", async () => {
    const note = await signPhoneChallenge(PHONE, "482913");
    expect(await checkPhoneCode(undefined, PHONE, "482913")).toBe("expired");
    expect(await checkPhoneCode(`${note.slice(0, -3)}abc`, PHONE, "482913")).toBe("expired");
    const token = await signWidgetToken({ tenantId: "t", tenantSlug: "s", allowedOrigin: "*" });
    expect(await checkPhoneCode(token, PHONE, "482913")).toBe("expired");
    vi.useFakeTimers({ now: Date.now() + 10 * 60 * 1000 + 1000 });
    expect(await checkPhoneCode(note, PHONE, "482913")).toBe("expired");
  });

  it("works from one route to the other", async () => {
    const token = await signWidgetToken({ tenantId: "t", tenantSlug: "s", allowedOrigin: "*" });
    const post = (path: string, body: unknown) =>
      new NextRequest(`https://fauward.com${path}`, {
        method: "POST",
        headers: { authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      });
    const sent = await (await send(post("/api/widget/phone/send", { phone: PHONE }))).json();
    expect(sent).toMatchObject({ sent: true, challenge: expect.any(String), devCode: expect.any(String) });
    const right = await verify(post("/api/widget/phone/verify", { phone: PHONE, code: sent.devCode, challenge: sent.challenge }));
    expect(await right.json()).toEqual({ verified: true });
    const wrong = await verify(post("/api/widget/phone/verify", { phone: PHONE, code: "000000", challenge: sent.challenge }));
    expect([wrong.status, (await wrong.json()).verified]).toEqual([400, false]);
  });
});
