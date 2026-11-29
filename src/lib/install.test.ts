import { describe, expect, it } from "vitest";

import { installMode, isIosDevice, isStandaloneDisplay } from "./install";

const UA = {
  iphoneSafari:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
  iphoneChrome:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0 Mobile/15E148 Safari/604.1",
  ipadOsDesktop:
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15",
  androidChrome:
    "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36",
  windowsEdge:
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 Edg/131.0",
};

describe("isIosDevice", () => {
  it.each([
    ["iPhone Safari", UA.iphoneSafari, "iPhone", 5, true],
    ["iPhone Chrome", UA.iphoneChrome, "iPhone", 5, true],
    ["iPad (iPadOS แจ้งตัวเป็น Mac + จอสัมผัส)", UA.ipadOsDesktop, "MacIntel", 5, true],
    ["Mac จริง (ไม่มีจอสัมผัส)", UA.ipadOsDesktop, "MacIntel", 0, false],
    ["Android", UA.androidChrome, "Linux armv81", 5, false],
    ["Windows", UA.windowsEdge, "Win32", 0, false],
  ])("%s → %s", (_label, ua, platform, touch, expected) => {
    expect(isIosDevice(ua, platform, touch)).toBe(expected);
  });
});

describe("isStandaloneDisplay", () => {
  it("display-mode: standalone หรือ navigator.standalone (iOS) = เปิดเป็นแอปแล้ว", () => {
    expect(isStandaloneDisplay(true, undefined)).toBe(true);
    expect(isStandaloneDisplay(false, true)).toBe(true);
    expect(isStandaloneDisplay(false, false)).toBe(false);
    expect(isStandaloneDisplay(false, undefined)).toBe(false);
  });
});

describe("installMode", () => {
  const base = { standalone: false, installed: false, canPrompt: false, ios: false };

  it("Chrome/Edge/Android ที่มี beforeinstallprompt → ปุ่ม prompt", () => {
    expect(installMode({ ...base, canPrompt: true })).toBe("prompt");
  });

  it("iPhone/iPad ที่ไม่มี beforeinstallprompt → ปุ่มคำแนะนำ iOS", () => {
    expect(installMode({ ...base, ios: true })).toBe("ios");
  });

  it("เปิดเป็นแอป (standalone) อยู่แล้ว → ซ่อน ทั้ง Android และ iOS", () => {
    expect(installMode({ ...base, standalone: true, canPrompt: true })).toBe("hidden");
    expect(installMode({ ...base, standalone: true, ios: true })).toBe("hidden");
  });

  it("ติดตั้งเสร็จแล้ว (appinstalled) → ซ่อน", () => {
    expect(installMode({ ...base, installed: true, canPrompt: true })).toBe("hidden");
  });

  it("browser ที่ติดตั้งไม่ได้ (เช่น Firefox desktop) → ซ่อน", () => {
    expect(installMode(base)).toBe("hidden");
  });
});
