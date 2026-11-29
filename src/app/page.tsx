import { redirect } from "next/navigation";

// หน้าแรกหลัง login คือแดชบอร์ด (คนที่ยังไม่ login จะถูก proxy พาไป /login ก่อนถึงตรงนี้)
export default function HomePage() {
  redirect("/dashboard");
}
