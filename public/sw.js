/*
 * Service worker ของ Expense Tracker — ออกแบบให้ปลอดภัยกับข้อมูลการเงิน
 *
 * แคช "เฉพาะ" ไฟล์ static ที่ไม่มีข้อมูลผู้ใช้:
 *   - /_next/static/*  (ชื่อไฟล์มี hash, ไม่เปลี่ยนเนื้อหา) → cache-first
 *   - ไอคอนของแอป                                     → cache-first
 *   - หน้า /offline (HTML คงที่ ไม่มีข้อมูลผู้ใช้)       → precache ตอน install
 *
 * ไม่แคชเด็ดขาด (ปล่อยผ่านเครือข่ายตามปกติ — SW ไม่แตะเลย):
 *   - หน้า HTML ทั้งหมด (navigation ใช้ network-first และ "ไม่เก็บ" ผลลัพธ์)
 *   - ข้อมูล RSC / Server Actions / ทุกคำขอที่ไม่ใช่ GET
 *   - Route Handlers (/api/* รวมถึงไฟล์ CSV)
 *   - คำขอไปโดเมนอื่นทั้งหมด (รวม Supabase ทุกโดเมน)
 *   - manifest และไฟล์อื่นที่ไม่อยู่ในรายการด้านบน
 * ไม่มีการอ่าน/เก็บ cookie หรือ session ใดๆ
 *
 * อัปเดต: เปลี่ยน CACHE_VERSION ทุกครั้งที่แก้ไฟล์นี้หรือรายการ precache
 */

const CACHE_VERSION = "v1";
const CACHE_PREFIX = "expense-tracker-static-";
const STATIC_CACHE = `${CACHE_PREFIX}${CACHE_VERSION}`;
const OFFLINE_URL = "/offline";

const PRECACHE_URLS = [OFFLINE_URL, "/icons/icon-192.png", "/icons/icon-512.png"];

/** ไฟล์ที่แคชแบบ cache-first ได้ (same-origin เท่านั้น) */
const STATIC_PATH = /^\/(?:_next\/static\/|icons\/|icon\.svg$|apple-icon\.png$)/;

/**
 * ตัดสินว่าจะจัดการคำขออย่างไร (แยกเป็นฟังก์ชันเพื่อให้ทดสอบได้)
 * @returns {"passthrough" | "network-first-offline" | "cache-first"}
 */
function strategyFor(request) {
  // ไม่ใช่ GET = Server Actions, ฟอร์ม, ลบ/แก้ข้อมูล → ห้ามแตะ
  if (request.method !== "GET") return "passthrough";

  const url = new URL(request.url);

  // โดเมนอื่นทั้งหมด (Supabase, ฯลฯ) → ห้ามแตะ
  if (url.origin !== self.location.origin) return "passthrough";

  // Route Handlers (รวม CSV) → ห้ามแตะ
  if (url.pathname === "/api" || url.pathname.startsWith("/api/")) return "passthrough";

  // ข้อมูล RSC (ข้อมูลผู้ใช้ตอนเปลี่ยนหน้า/prefetch) → ห้ามแตะ
  if (request.headers.get("RSC") || url.searchParams.has("_rsc")) return "passthrough";

  // เปลี่ยนหน้า (เปิด URL/รีเฟรช) → network-first, ออฟไลน์ค่อยแสดง /offline
  if (request.mode === "navigate") return "network-first-offline";

  if (STATIC_PATH.test(url.pathname)) return "cache-first";

  return "passthrough";
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(STATIC_CACHE);
      // credentials: "omit" → ไม่ส่ง cookie ไปตอน precache (ไฟล์เหล่านี้ไม่ต้อง login)
      await cache.addAll(PRECACHE_URLS.map((u) => new Request(u, { credentials: "omit", cache: "reload" })));

      // แคช CSS/JS ที่หน้า /offline ใช้ (best effort) ให้หน้าออฟไลน์แสดงสวยแม้ยังไม่เคยโหลดไฟล์เหล่านั้น
      try {
        const res = await cache.match(OFFLINE_URL);
        const html = res ? await res.text() : "";
        const assets = [...html.matchAll(/(?:href|src)="(\/_next\/static\/[^"]+)"/g)].map((m) => m[1]);
        await Promise.all(
          [...new Set(assets)].map((u) =>
            cache.add(new Request(u, { credentials: "omit" })).catch(() => undefined),
          ),
        );
      } catch {
        // ไม่เป็นไร — หน้าออฟไลน์ยังแสดงได้ (HTML ล้วน)
      }

      // ใช้ SW ใหม่ทันที: ปลอดภัยเพราะ SW นี้ไม่แคชหน้า/ข้อมูล หน้าเว็บจึงไม่ปนเวอร์ชัน
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      // ลบแคชเวอร์ชันเก่า "ของเราเท่านั้น" (ไม่แตะแคชอื่นของโดเมนเดียวกัน)
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((k) => k.startsWith(CACHE_PREFIX) && k !== STATIC_CACHE).map((k) => caches.delete(k)),
      );
      // ควบคุมแท็บที่เปิดอยู่ หลังล้างแคชเสร็จแล้วเท่านั้น (ไม่สั่ง reload หน้า — ไม่ทำให้ข้อมูลในฟอร์มหาย)
      await self.clients.claim();
    })(),
  );
});

async function cacheFirst(request) {
  const cache = await caches.open(STATIC_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;

  const response = await fetch(request);
  // เก็บเฉพาะคำตอบที่สำเร็จ, same-origin, และไม่ได้ห้ามเก็บ
  const cacheControl = response.headers.get("Cache-Control") || "";
  if (response.ok && response.type === "basic" && !/no-store|private/i.test(cacheControl)) {
    await cache.put(request, response.clone());
  }
  return response;
}

async function networkFirstOffline(request) {
  try {
    // ไม่เก็บผลลัพธ์ลงแคช — หน้า HTML มีข้อมูลผู้ใช้
    return await fetch(request);
  } catch {
    const offline = await caches.match(OFFLINE_URL, { cacheName: STATIC_CACHE });
    return (
      offline ||
      new Response("ออฟไลน์ — กรุณาเชื่อมต่ออินเทอร์เน็ตแล้วลองใหม่", {
        status: 503,
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      })
    );
  }
}

self.addEventListener("fetch", (event) => {
  const strategy = strategyFor(event.request);
  if (strategy === "passthrough") return; // ไม่เรียก respondWith → browser จัดการตามปกติ
  if (strategy === "cache-first") event.respondWith(cacheFirst(event.request));
  else event.respondWith(networkFirstOffline(event.request));
});
