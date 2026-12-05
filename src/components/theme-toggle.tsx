"use client";

import { useSyncExternalStore } from "react";

import { getPreferenceSnapshot, getServerPreference, setThemePreference, subscribe } from "@/components/theme-store";
import { MonitorIcon, MoonIcon, SunIcon } from "@/components/ui/icons";
import { SegmentedControl, type SegmentedOption } from "@/components/ui/segmented-control";
import type { ThemePreference } from "@/lib/theme";

const OPTIONS: SegmentedOption<ThemePreference>[] = [
  { value: "light", label: "สว่าง", icon: <SunIcon /> },
  { value: "dark", label: "มืด", icon: <MoonIcon /> },
  { value: "system", label: "ตามระบบ", icon: <MonitorIcon /> },
];

/**
 * ปุ่มเลือกธีม สว่าง / มืด / ตามระบบ (ค่าเริ่มต้น = ตามระบบ, จำค่าไว้ใน localStorage)
 * เป็น radio group จริง: Tab เข้ากลุ่ม · ลูกศรเลือก · มีป้ายกลุ่ม "ธีม" · ตัวที่เลือกอยู่แสดงทั้งไอคอนและข้อความ
 * compact (navbar จอใหญ่) = ตัวที่ไม่ได้เลือกเหลือแค่ไอคอน (ชื่อยังมี tooltip และ screen reader อ่านได้)
 */
export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const preference = useSyncExternalStore(subscribe, getPreferenceSnapshot, getServerPreference);
  return (
    <SegmentedControl
      label="ธีม"
      options={OPTIONS}
      value={preference}
      onChange={setThemePreference}
      hideLabel={compact}
      collapseUnselected={compact}
      size={compact ? "sm" : "md"}
    />
  );
}
