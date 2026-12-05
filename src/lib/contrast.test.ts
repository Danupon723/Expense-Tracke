import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";

describe("design tokens", () => {
  it("ทุกคู่สีผ่าน WCAG AA ทั้งธีมสว่างและมืด (scripts/check-contrast.mjs)", () => {
    // ถ้าไม่ผ่าน สคริปต์ออกด้วยรหัส 1 → execFileSync throw พร้อมรายการคู่ที่ไม่ผ่าน
    const out = execFileSync(process.execPath, ["scripts/check-contrast.mjs"], { encoding: "utf8" });
    expect(out).toContain("ผ่านทั้งหมด");
  });
});
