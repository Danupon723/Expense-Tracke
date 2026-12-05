// เลิกทำการลบ: เก็บการลบไว้ก่อน N มิลลิวินาที ถ้าไม่เลิกทำจึงลบจริง (commit)
// ทำเป็น manager นอก React เพื่อให้ "ยังนับเวลาต่อ" แม้ผู้ใช้เปลี่ยนหน้า และทดสอบด้วย fake timers ได้
// หมายเหตุ: ถ้าปิดแท็บก่อนครบเวลา รายการจะยังไม่ถูกลบ (ปลอดภัยไว้ก่อน)

export type UndoManager = {
  /** เริ่มนับถอยหลัง — ครบเวลาแล้วเรียก commit (key ซ้ำ = commit ตัวเก่าทันทีแล้วเริ่มใหม่) */
  schedule(key: string, commit: () => void | Promise<void>, ms: number): void;
  /** เลิกทำ: ยกเลิกการลบ (คืน true ถ้ามีรายการที่รออยู่) */
  undo(key: string): boolean;
  /** ลบจริงเดี๋ยวนี้ (เช่น ผู้ใช้ปิดแถบแจ้งเตือน) */
  commitNow(key: string): Promise<void>;
  has(key: string): boolean;
  /** รายการที่กำลังรอลบ — ค่าเดิมอ้างอิงเดิมจนกว่าจะเปลี่ยน (ใช้กับ useSyncExternalStore) */
  snapshot(): ReadonlySet<string>;
  subscribe(listener: () => void): () => void;
};

export function createUndoManager(timers: {
  setTimeout: (fn: () => void, ms: number) => unknown;
  clearTimeout: (id: unknown) => void;
} = { setTimeout: (fn, ms) => setTimeout(fn, ms), clearTimeout: (id) => clearTimeout(id as ReturnType<typeof setTimeout>) }): UndoManager {
  const pending = new Map<string, { timer: unknown; commit: () => void | Promise<void> }>();
  const listeners = new Set<() => void>();
  let current: ReadonlySet<string> = new Set();

  const emit = () => {
    current = new Set(pending.keys());
    listeners.forEach((l) => l());
  };

  async function commitNow(key: string) {
    const entry = pending.get(key);
    if (!entry) return;
    timers.clearTimeout(entry.timer);
    // เอาออกจากคิวหลัง commit เสร็จ → ระหว่างรอ server รายการยังซ่อนอยู่ (ไม่แว้บกลับมา)
    try {
      await entry.commit();
    } finally {
      pending.delete(key);
      emit();
    }
  }

  return {
    schedule(key, commit, ms) {
      if (pending.has(key)) commitNow(key).catch(() => {}); // ข้อผิดพลาดของ commit ให้ commit จัดการเอง
      const timer = timers.setTimeout(() => {
        commitNow(key).catch(() => {});
      }, ms);
      pending.set(key, { timer, commit });
      emit();
    },
    undo(key) {
      const entry = pending.get(key);
      if (!entry) return false;
      timers.clearTimeout(entry.timer);
      pending.delete(key);
      emit();
      return true;
    },
    commitNow,
    has: (key) => pending.has(key),
    snapshot: () => current,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
