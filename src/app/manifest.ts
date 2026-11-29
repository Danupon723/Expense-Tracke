import type { MetadataRoute } from "next";

/** สีธีม — ตรงกับ navbar (ขาว) และพื้นหลังแอป (zinc-50) */
export const THEME_COLOR = "#ffffff";
export const BACKGROUND_COLOR = "#fafafa";

/** Web App Manifest — Next.js เสิร์ฟที่ /manifest.webmanifest และใส่ <link rel="manifest"> ให้เอง */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/dashboard",
    name: "Expense Tracker",
    short_name: "รายรับรายจ่าย",
    description: "บันทึกรายรับรายจ่ายส่วนตัว ดูสรุปรายเดือนและกราฟสัดส่วนค่าใช้จ่ายแยกตามหมวดหมู่",
    lang: "th",
    dir: "ltr",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: BACKGROUND_COLOR,
    theme_color: THEME_COLOR,
    categories: ["finance", "productivity"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
