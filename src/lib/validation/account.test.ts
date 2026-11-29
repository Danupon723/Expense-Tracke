import { describe, expect, it } from "vitest";

import { safeNextPath } from "../safe-redirect";
import {
  changeEmailSchema,
  changePasswordSchema,
  confirmEmailMatches,
  deleteAccountSchema,
  fieldErrors,
  forgotPasswordSchema,
  newPasswordSchema,
  resetPasswordSchema,
} from "./account";

const errs = <T extends { safeParse: (v: unknown) => { success: boolean; error?: unknown } }>(schema: T, input: unknown) => {
  const r = schema.safeParse(input) as { success: boolean; error?: Parameters<typeof fieldErrors>[0] };
  expect(r.success).toBe(false);
  return fieldErrors<string>(r.error!);
};

describe("newPasswordSchema (ความยาว/ความแข็งแรงเบื้องต้น)", () => {
  it.each(["abcd1234", "รหัสผ่าน2026", "Correct horse 9"])("รับ %j", (pw) => {
    expect(newPasswordSchema.safeParse(pw).success).toBe(true);
  });

  it.each([
    ["", "กรุณากรอกรหัสผ่านใหม่"],
    ["abc123", "รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร"],
    ["abcdefgh", "รหัสผ่านต้องมีทั้งตัวอักษรและตัวเลข"],
    ["12345678", "รหัสผ่านต้องมีทั้งตัวอักษรและตัวเลข"],
    [" abcd1234", "รหัสผ่านต้องไม่ขึ้นต้นหรือลงท้ายด้วยช่องว่าง"],
    ["a1".repeat(37), "รหัสผ่านยาวเกินไป"], // 74 ไบต์
    ["ก1".repeat(20), "รหัสผ่านยาวเกินไป"], // อักษรไทย 3 ไบต์/ตัว → 80 ไบต์ (40 ตัวอักษร)
  ])("ปฏิเสธ %j → %s", (pw, message) => {
    const r = newPasswordSchema.safeParse(pw);
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].message).toBe(message);
  });

  it("ค่าที่ไม่ใช่ string (เช่น null จาก FormData) → ข้อความไทย ไม่ throw", () => {
    expect(newPasswordSchema.safeParse(null).error?.issues[0].message).toBe("กรุณากรอกรหัสผ่านใหม่");
  });
});

describe("forgotPasswordSchema / changeEmailSchema", () => {
  it("ตัดช่องว่างและแปลงเป็นตัวพิมพ์เล็ก", () => {
    expect(forgotPasswordSchema.parse({ email: "  User@Example.COM " })).toEqual({ email: "user@example.com" });
    expect(changeEmailSchema.parse({ email: "New@Mail.com" })).toEqual({ email: "new@mail.com" });
  });

  it.each([
    ["", "กรุณากรอกอีเมล"],
    ["not-an-email", "รูปแบบอีเมลไม่ถูกต้อง"],
    [`${"a".repeat(250)}@x.co`, "อีเมลยาวเกินไป"],
  ])("ปฏิเสธ %j", (email, message) => {
    expect(errs(forgotPasswordSchema, { email }).email).toBe(message);
  });
});

describe("resetPasswordSchema", () => {
  it("รหัสผ่านทั้งสองช่องต้องตรงกัน", () => {
    expect(resetPasswordSchema.safeParse({ password: "abcd1234", confirmPassword: "abcd1234" }).success).toBe(true);
    expect(errs(resetPasswordSchema, { password: "abcd1234", confirmPassword: "abcd12345" }).confirmPassword).toBe(
      "รหัสผ่านทั้งสองช่องไม่ตรงกัน",
    );
  });

  it("ช่องว่าง → ข้อความครบทุกช่อง", () => {
    expect(errs(resetPasswordSchema, { password: null, confirmPassword: null })).toEqual({
      password: "กรุณากรอกรหัสผ่านใหม่",
      confirmPassword: "กรุณายืนยันรหัสผ่าน",
    });
  });
});

describe("changePasswordSchema", () => {
  const valid = { currentPassword: "old-pass1", newPassword: "new-pass2", confirmPassword: "new-pass2" };

  it("รับข้อมูลที่ถูกต้อง", () => {
    expect(changePasswordSchema.safeParse(valid).success).toBe(true);
  });

  it("ต้องกรอกรหัสผ่านปัจจุบัน", () => {
    expect(errs(changePasswordSchema, { ...valid, currentPassword: "" }).currentPassword).toBe("กรุณากรอกรหัสผ่านปัจจุบัน");
  });

  it("รหัสใหม่ต้องตรงกับช่องยืนยัน และต้องไม่ซ้ำรหัสปัจจุบัน", () => {
    expect(errs(changePasswordSchema, { ...valid, confirmPassword: "nope1234" }).confirmPassword).toBe(
      "รหัสผ่านใหม่ทั้งสองช่องไม่ตรงกัน",
    );
    expect(
      errs(changePasswordSchema, { currentPassword: "same-pass1", newPassword: "same-pass1", confirmPassword: "same-pass1" })
        .newPassword,
    ).toBe("รหัสผ่านใหม่ต้องไม่ซ้ำกับรหัสผ่านปัจจุบัน");
  });
});

describe("deleteAccountSchema + confirmEmailMatches", () => {
  it("ต้องพิมพ์อีเมลและรหัสผ่าน", () => {
    expect(errs(deleteAccountSchema, { confirmEmail: "", password: "" })).toEqual({
      confirmEmail: "กรุณาพิมพ์อีเมลของคุณเพื่อยืนยัน",
      password: "กรุณากรอกรหัสผ่านเพื่อยืนยัน",
    });
  });

  it("อีเมลยืนยันต้องตรงกับอีเมลบัญชี (ไม่สนตัวพิมพ์/ช่องว่าง)", () => {
    expect(confirmEmailMatches(" Me@Example.com ", "me@example.com")).toBe(true);
    expect(confirmEmailMatches("me@example.co", "me@example.com")).toBe(false);
    expect(confirmEmailMatches("", "me@example.com")).toBe(false);
    expect(confirmEmailMatches("me@example.com", null)).toBe(false);
  });
});

describe("safeNextPath (กัน open redirect)", () => {
  it.each([
    ["/reset-password", "/reset-password"],
    ["/account", "/account"],
    ["/transactions?month=2026-11", "/transactions?month=2026-11"],
    ["/", "/dashboard"],
    ["//evil.com", "/dashboard"],
    ["/\\evil.com", "/dashboard"],
    ["https://evil.com", "/dashboard"],
    ["javascript:alert(1)", "/dashboard"],
    ["/a\r\nSet-Cookie: x", "/dashboard"],
    [null, "/dashboard"],
  ])("%j → %s", (input, expected) => {
    expect(safeNextPath(input)).toBe(expected);
  });
});
