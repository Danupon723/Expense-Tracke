"use client"; // error boundary ต้องเป็น Client Component

import { ErrorView } from "@/components/error-view";

/** error ของหน้านอกแอปหลัก (เช่น หน้า login) — error ในแอปที่ login แล้วใช้ (app)/error.tsx เพื่อคง navbar */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  return <ErrorView error={error} retry={retry} />;
}
