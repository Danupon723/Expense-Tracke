// ตรวจ contrast (WCAG 2.x) ของคู่สีใน design tokens (src/app/globals.css) ทั้งธีมสว่างและมืด
// ใช้: npm run check:contrast  — ออกด้วยรหัส 1 ถ้ามีคู่ที่ไม่ผ่าน
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../src/app/globals.css", import.meta.url), "utf8");
const raw = new Map();
for (const m of css.matchAll(/--color-([\w-]+):\s*([^;]+);/g)) raw.set(m[1], m[2].trim());

/** คืน [สว่าง, มืด] ของ token (ตาม alias var(--color-x) และ light-dark(a, b)) */
function resolve(name, seen = new Set()) {
  if (seen.has(name)) throw new Error(`alias วน: ${name}`);
  seen.add(name);
  const v = raw.get(name);
  if (!v) throw new Error(`ไม่พบ token: ${name}`);
  const ld = v.match(/^light-dark\(\s*(#[0-9a-fA-F]{6})\s*,\s*(#[0-9a-fA-F]{6})\s*\)$/);
  if (ld) return [ld[1], ld[2]];
  const alias = v.match(/^var\(--color-([\w-]+)\)$/);
  if (alias) return resolve(alias[1], seen);
  if (/^#[0-9a-fA-F]{6}$/.test(v)) return [v, v];
  throw new Error(`อ่านค่าไม่ได้: ${name} = ${v}`);
}

function lum(hex) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
export function ratio(a, b) {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

const T = 4.5; // ข้อความ
const U = 3; // องค์ประกอบ UI
const pairs = [
  // ข้อความทั่วไป
  ["ink", "surface", T], ["ink", "canvas", T], ["ink", "sunken", T],
  ["ink-soft", "surface", T], ["ink-soft", "canvas", T], ["ink-soft", "sunken", T],
  ["ink-faint", "surface", T], ["ink-faint", "canvas", T], ["ink-faint", "sunken", T],
  ["zinc-700", "zinc-100", T],
  // เส้นขอบช่องกรอก / focus ring / สวิตช์ปิด
  ["line-strong", "surface", U], ["line-strong", "canvas", U], ["focus", "surface", U], ["focus", "canvas", U],
  ["zinc-500", "surface", U],
  // สีหลัก
  ["brand-700", "surface", T], ["brand-700", "canvas", T], ["brand-700", "brand-50", T], ["brand-800", "brand-50", T],
  ["white", "brand-700", T], ["white", "brand-800", T], ["brand-600", "surface", U],
  // รายรับ / สำเร็จ
  ["income-700", "surface", T], ["income-700", "canvas", T], ["income-700", "income-50", T], ["income-800", "income-50", T],
  ["income-500", "surface", U], ["income-600", "surface", U], ["white", "income-700", T],
  // รายจ่าย
  ["expense-600", "surface", T], ["expense-600", "canvas", T], ["expense-600", "expense-50", T], ["expense-700", "expense-50", T],
  ["expense-500", "surface", U],
  // ผิดพลาด
  ["danger-600", "surface", T], ["danger-600", "danger-50", T], ["danger-700", "danger-50", T],
  ["danger-500", "surface", U], ["white", "danger-600", T], ["white", "danger-700", T],
  // คำเตือน
  ["warning-800", "surface", T], ["warning-800", "canvas", T], ["warning-800", "warning-50", T], ["warning-900", "warning-50", T],
  ["warning-700", "surface", U],
  // ข้อมูล
  ["info-800", "info-50", T], ["info-800", "surface", T],
];

let failed = 0;
for (const [i, theme] of ["สว่าง", "มืด"].entries()) {
  for (const [fg, bg, min] of pairs) {
    const r = ratio(resolve(fg)[i], resolve(bg)[i]);
    const ok = r >= min;
    if (!ok) failed++;
    if (!ok || process.argv.includes("--all")) console.log(`${ok ? "ผ่าน" : "ไม่ผ่าน"} [${theme}] ${fg} บน ${bg}: ${r.toFixed(2)} (ต้อง ≥ ${min})`);
  }
}
console.log(failed ? `\nไม่ผ่าน ${failed} คู่` : `ผ่านทั้งหมด ${pairs.length * 2} คู่ (สว่าง+มืด)`);
process.exit(failed ? 1 : 0);
