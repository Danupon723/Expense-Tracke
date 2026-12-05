import { runInNewContext } from "node:vm";

import { describe, expect, it } from "vitest";

import { parseHidden, PRIVACY_INIT_SCRIPT, PRIVACY_STORAGE_KEY } from "./privacy";

function run(stored: string | null, throws = false) {
  const attrs: Record<string, string> = {};
  const ctx = {
    localStorage: {
      getItem: (k: string) => {
        if (throws) throw new Error("blocked");
        return k === PRIVACY_STORAGE_KEY ? stored : null;
      },
    },
    document: { documentElement: { setAttribute: (k: string, v: string) => (attrs[k] = v) } },
  };
  runInNewContext(PRIVACY_INIT_SCRIPT, ctx);
  return attrs;
}

describe("privacy", () => {
  it("parseHidden: เฉพาะ '1' = ซ่อน", () => {
    expect(parseHidden("1")).toBe(true);
    expect(parseHidden("0")).toBe(false);
    expect(parseHidden(null)).toBe(false);
  });
  it("สคริปต์ตั้ง data-privacy=on เมื่อเคยซ่อนไว้", () => {
    expect(run("1")).toEqual({ "data-privacy": "on" });
  });
  it("ไม่ได้ซ่อน/ไม่มีค่า/localStorage ถูกปิด → ไม่ตั้งและไม่ throw", () => {
    expect(run("0")).toEqual({});
    expect(run(null)).toEqual({});
    expect(run(null, true)).toEqual({});
  });
});
