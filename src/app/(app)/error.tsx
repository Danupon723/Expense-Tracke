"use client"; // error boundary ต้องเป็น Client Component

import { ErrorView } from "@/components/error-view";

/** error ของหน้าในแอป: แสดงภายใน layout (navbar/sidebar ยังอยู่) — "หน้าแรก" = แดชบอร์ด */
export default function AppErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  return <ErrorView error={error} retry={retry} homeHref="/dashboard" />;
}
