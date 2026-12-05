import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createUndoManager } from "./undo";

describe("undo manager", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("ครบเวลาแล้วลบจริง ไม่ลบก่อนหน้านั้น", async () => {
    const m = createUndoManager();
    const commit = vi.fn();
    m.schedule("a", commit, 6000);
    expect(m.has("a")).toBe(true);
    await vi.advanceTimersByTimeAsync(5999);
    expect(commit).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(commit).toHaveBeenCalledTimes(1);
    expect(m.has("a")).toBe(false);
  });

  it("เลิกทำภายในเวลา → ไม่ลบเลย", async () => {
    const m = createUndoManager();
    const commit = vi.fn();
    m.schedule("a", commit, 6000);
    expect(m.undo("a")).toBe(true);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(commit).not.toHaveBeenCalled();
    expect(m.undo("a")).toBe(false); // เลิกทำซ้ำ/หลังลบไปแล้ว
  });

  it("commitNow ลบทันทีและไม่ลบซ้ำเมื่อครบเวลา", async () => {
    const m = createUndoManager();
    const commit = vi.fn();
    m.schedule("a", commit, 6000);
    await m.commitNow("a");
    expect(commit).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(commit).toHaveBeenCalledTimes(1);
  });

  it("แต่ละรายการแยกกัน", async () => {
    const m = createUndoManager();
    const a = vi.fn();
    const b = vi.fn();
    m.schedule("a", a, 6000);
    m.schedule("b", b, 6000);
    m.undo("a");
    await vi.advanceTimersByTimeAsync(6000);
    expect(a).not.toHaveBeenCalled();
    expect(b).toHaveBeenCalledTimes(1);
  });

  it("ระหว่างรอ server ตอบ รายการยังอยู่ในสถานะรอลบ (ซ่อนไว้) และ commit ล้มเหลวก็เคลียร์สถานะ", async () => {
    const m = createUndoManager();
    let release!: () => void;
    m.schedule("a", () => new Promise<void>((r) => (release = r)), 100);
    await vi.advanceTimersByTimeAsync(100);
    expect(m.has("a")).toBe(true);
    release();
    await vi.advanceTimersByTimeAsync(0);
    expect(m.has("a")).toBe(false);

    m.schedule("b", () => Promise.reject(new Error("x")), 100);
    const p = m.commitNow("b");
    await expect(p).rejects.toThrow("x");
    expect(m.has("b")).toBe(false);
  });

  it("snapshot เปลี่ยนอ้างอิงเฉพาะเมื่อสถานะเปลี่ยน + แจ้ง subscriber", () => {
    const m = createUndoManager();
    const listener = vi.fn();
    const off = m.subscribe(listener);
    const s0 = m.snapshot();
    expect(m.snapshot()).toBe(s0);
    m.schedule("a", () => {}, 100);
    expect(m.snapshot()).not.toBe(s0);
    expect([...m.snapshot()]).toEqual(["a"]);
    expect(listener).toHaveBeenCalled();
    off();
  });

  it("schedule key ซ้ำ → commit ตัวเก่าทันที", async () => {
    const m = createUndoManager();
    const first = vi.fn();
    m.schedule("a", first, 6000);
    m.schedule("a", () => {}, 6000);
    await vi.advanceTimersByTimeAsync(0);
    expect(first).toHaveBeenCalledTimes(1);
  });
});
