import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { categoryColor } from "./chart-colors";

// ตัวแปร --cat-N ใน globals.css (ใช้กับไอคอนหมวดบนรายการ) ต้องตรงกับสีกราฟใน chart-colors.ts เสมอ
describe("สีหมวดหมู่ใน CSS ตรงกับกราฟ", () => {
  const css = readFileSync("src/app/globals.css", "utf8");
  const cssPair = (name: string) => {
    const m = css.match(new RegExp(`--${name}:\\s*light-dark\\((#[0-9a-f]{6}),\\s*(#[0-9a-f]{6})\\)`, "i"));
    if (!m) throw new Error(`ไม่พบ --${name}`);
    return { light: m[1].toLowerCase(), dark: m[2].toLowerCase() };
  };

  it.each([0, 1, 2, 3, 4, 5, 6, 7])("ช่อง %i", (slot) => {
    const c = cssPair(`cat-${slot}`);
    expect(c.light).toBe(categoryColor(slot, "light"));
    expect(c.dark).toBe(categoryColor(slot, "dark"));
  });

  it("สีเทา (ไม่ระบุ/อื่นๆ)", () => {
    const c = cssPair("cat-neutral");
    expect(c.light).toBe(categoryColor(null, "light"));
    expect(c.dark).toBe(categoryColor(null, "dark"));
  });
});
