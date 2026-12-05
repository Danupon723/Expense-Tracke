import "server-only";

import { readFileSync } from "node:fs";
import path from "node:path";

/**
 * เฉพาะหน้า /style-guide (dev): สร้าง CSS ที่ "ตรึง" ค่า token ของธีมสว่าง/มืดไว้ใต้ class `.sg-light` / `.sg-dark`
 * เหตุผล: ตอน build ตัวแปลง CSS (lightningcss) แปลง light-dark() เป็นตัวแปรสลับที่ resolve ที่ :root ครั้งเดียว
 * → การครอบ <div class="dark"> ในหน้าสว่างจึงไม่เปลี่ยนสี ต้องประกาศค่าซ้ำใต้ scope เอง
 * (ธีมจริงของแอปสลับที่ <html> จึงไม่ได้รับผลกระทบ และไม่มีโค้ดนี้ใน production)
 */

/** แยกอาร์กิวเมนต์ระดับบนสุดของ light-dark(a, b) โดยนับวงเล็บซ้อน (เช่น rgb(...)) */
function splitArgs(inner: string): [string, string] {
  let depth = 0;
  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i];
    if (ch === "(") depth++;
    else if (ch === ")") depth--;
    else if (ch === "," && depth === 0) return [inner.slice(0, i).trim(), inner.slice(i + 1).trim()];
  }
  throw new Error(`light-dark ผิดรูปแบบ: ${inner}`);
}

/** แทน light-dark(a, b) ทุกตำแหน่งในค่าด้วย a (สว่าง) หรือ b (มืด) */
export function pickTheme(value: string, theme: "light" | "dark"): string {
  const key = "light-dark(";
  let out = value;
  for (let at = out.indexOf(key); at !== -1; at = out.indexOf(key)) {
    let depth = 1;
    let end = at + key.length;
    while (depth > 0 && end < out.length) {
      if (out[end] === "(") depth++;
      else if (out[end] === ")") depth--;
      end++;
    }
    const [light, dark] = splitArgs(out.slice(at + key.length, end - 1));
    out = out.slice(0, at) + (theme === "light" ? light : dark) + out.slice(end);
  }
  return out;
}

export function scopedThemeCss(): string {
  const css = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");
  // ตัวแปรที่เกี่ยวกับธีม = มี light-dark() หรืออ้างอิง --color-* (alias ต้องประกาศซ้ำด้วย ไม่งั้นค่าถูกตรึงที่ :root)
  const decls = [...css.matchAll(/^\s*(--(?:color|shadow|series)-[\w-]+):\s*([^;]+);/gm)]
    .map((m) => [m[1], m[2].replace(/\s+/g, " ").trim()] as const)
    .filter(([, v]) => v.includes("light-dark(") || v.includes("var(--color-"));
  const block = (theme: "light" | "dark") => decls.map(([k, v]) => `${k}:${pickTheme(v, theme)};`).join("");
  return `.sg-light{${block("light")}}.sg-dark{${block("dark")}}`;
}
