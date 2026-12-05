import { createUndoManager } from "@/lib/undo";

/** ระยะเวลาที่ "เลิกทำ" การลบได้ก่อนลบจริง */
export const UNDO_MS = 6000;

/**
 * รายการที่ลบแล้วและกำลังรอ (ซ่อนจากหน้าจอ ยังไม่ลบจากฐานข้อมูล) — อยู่ระดับ module
 * เพื่อให้นับเวลาต่อแม้ผู้ใช้เปลี่ยนหน้าไปแล้ว
 */
export const pendingDeletes = createUndoManager();
