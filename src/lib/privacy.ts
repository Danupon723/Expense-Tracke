// โหมดซ่อนยอดเงิน (กันคนข้างๆ แอบดูหน้าจอ) — logic ล้วน + สคริปต์ใน <head>
// ค่าเก็บใน localStorage (เฉพาะเครื่องนี้) ไม่ส่งไป server

export const PRIVACY_STORAGE_KEY = "hide-amounts";

export function parseHidden(value: unknown): boolean {
  return value === "1";
}

/** ตั้ง data-privacy="on" บน <html> ก่อนวาดหน้า → ยอดเงินไม่เคยแว้บให้เห็นตอนโหลด (CSS ใน globals.css ซ่อนให้) */
export const PRIVACY_INIT_SCRIPT = `(function(){try{if(localStorage.getItem(${JSON.stringify(
  PRIVACY_STORAGE_KEY,
)})==="1")document.documentElement.setAttribute("data-privacy","on")}catch(e){}})();`;
