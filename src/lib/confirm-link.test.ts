import { describe, expect, it } from "vitest";

import { parseRecoveryLink } from "./confirm-link";

const HASH = "a1b2c3d4e5f6a7b8c9d0e1f2";

describe("parseRecoveryLink", () => {
  it("token_hash + type=recovery → รับ และ next เริ่มต้นเป็น /reset-password", () => {
    expect(parseRecoveryLink({ token_hash: HASH, type: "recovery" })).toEqual({ kind: "token", tokenHash: HASH, next: "/reset-password" });
  });
  it("type อื่นไม่รับ (signup, email_change, magiclink, ว่าง)", () => {
    for (const type of ["signup", "email_change", "magiclink", "invite", "", undefined]) {
      expect(parseRecoveryLink({ token_hash: HASH, type })).toBeNull();
    }
  });
  it("token ผิดรูปแบบไม่รับ", () => {
    for (const token_hash of ["short", "has space token!", "x".repeat(300), "<script>alert(1)</script>"]) {
      expect(parseRecoveryLink({ token_hash, type: "recovery" })).toBeNull();
    }
  });
  it("next ภายนอกเว็บถูกแทนด้วยค่าเริ่มต้น", () => {
    for (const next of ["//evil.com", "https://evil.com", "/\\evil.com"]) {
      expect(parseRecoveryLink({ token_hash: HASH, type: "recovery", next })).toMatchObject({ next: "/reset-password" });
    }
    expect(parseRecoveryLink({ token_hash: HASH, type: "recovery", next: "/account" })).toMatchObject({ next: "/account" });
  });
  it("แบบ code รับเฉพาะ next=/reset-password", () => {
    expect(parseRecoveryLink({ code: HASH, next: "/reset-password" })).toEqual({ kind: "code", code: HASH, next: "/reset-password" });
    expect(parseRecoveryLink({ code: HASH })).toMatchObject({ kind: "code" });
    expect(parseRecoveryLink({ code: HASH, next: "/dashboard" })).toBeNull();
  });
  it("ไม่มีพารามิเตอร์ / เป็น array → ใช้ค่าแรก", () => {
    expect(parseRecoveryLink({})).toBeNull();
    expect(parseRecoveryLink({ token_hash: [HASH, "x"], type: ["recovery"] })).toMatchObject({ kind: "token", tokenHash: HASH });
  });
});
