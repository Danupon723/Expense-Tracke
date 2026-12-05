// สัญญาณ "เปิดฟอร์มเพิ่มรายการ" ระหว่างปุ่มต่างๆ (แถบบน / ปุ่มลอย / empty state) กับตัวฟอร์มที่วางไว้ใน layout
export const QUICK_ADD_EVENT = "expense-tracker:quick-add";

export function openQuickAdd() {
  window.dispatchEvent(new Event(QUICK_ADD_EVENT));
}

/** ควรจับคีย์ลัด N ไหม: ไม่มีปุ่มประกอบ, ไม่ได้พิมพ์อยู่ในช่องกรอก, ไม่มี dialog เปิดอยู่ (ใช้ e.code → ไม่ขึ้นกับภาษาคีย์บอร์ด) */
export function isQuickAddShortcut(
  e: Pick<KeyboardEvent, "code" | "ctrlKey" | "metaKey" | "altKey" | "shiftKey" | "repeat" | "defaultPrevented">,
  target: { tagName?: string; isContentEditable?: boolean } | null,
  dialogOpen: boolean,
): boolean {
  if (e.code !== "KeyN" || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.repeat || e.defaultPrevented) return false;
  if (dialogOpen) return false;
  const tag = target?.tagName?.toUpperCase();
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target?.isContentEditable) return false;
  return true;
}
