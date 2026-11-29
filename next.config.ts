import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        // service worker: ห้าม cache ตัวไฟล์ (ผู้ใช้ได้เวอร์ชันล่าสุดเสมอ)
        // CSP ใช้กับ "ตัว SW เท่านั้น" (ไม่กระทบหน้าอื่นของแอป):
        //   SW โหลดสคริปต์/ยิง fetch ได้เฉพาะ same-origin — คำขอไป Supabase ถูกปล่อยผ่านโดย browser ไม่ได้ผ่าน SW
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          {
            key: "Content-Security-Policy",
            value: "default-src 'self'; script-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'",
          },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
    ];
  },
};

export default nextConfig;
