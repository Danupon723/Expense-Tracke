// สร้างไอคอน PNG ของ PWA จาก SVG ใน assets/ — รัน: npm run icons
// ใช้ @resvg/resvg-js (devDependency) แปลง SVG → PNG ได้ผลเหมือนกันทุกเครื่อง
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { Resvg } from "@resvg/resvg-js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = (name) => readFile(join(root, "assets", name), "utf8");

const icon = await src("icon.svg");
const maskable = await src("icon-maskable.svg");

const outputs = [
  // manifest (Android / Chrome)
  { svg: icon, size: 192, out: "public/icons/icon-192.png" },
  { svg: icon, size: 512, out: "public/icons/icon-512.png" },
  { svg: maskable, size: 512, out: "public/icons/maskable-512.png" },
  // iOS: พื้นเต็มขอบ (iOS ตัดมุมเอง และไม่รองรับพื้นโปร่งใส) — Next ใส่ <link rel="apple-touch-icon"> ให้อัตโนมัติ
  { svg: maskable, size: 180, out: "src/app/apple-icon.png" },
];

for (const { svg, size, out } of outputs) {
  const png = new Resvg(svg, { fitTo: { mode: "width", value: size } }).render().asPng();
  const file = join(root, out);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, png);
  console.log(`✓ ${out} (${size}×${size}, ${png.length} bytes)`);
}
