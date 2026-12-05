import type { MetadataRoute } from "next";

/** แอปส่วนตัวที่ต้อง login — ไม่ให้บอทจัดทำดัชนีหน้าใดๆ */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } };
}
