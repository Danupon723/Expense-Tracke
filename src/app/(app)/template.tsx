/**
 * template ต่างจาก layout ตรงที่ mount ใหม่ทุกครั้งที่เปลี่ยนหน้า → เล่นแอนิเมชันเข้าหน้า (fade + เลื่อนขึ้นเล็กน้อย ~220ms)
 * ผู้ใช้ที่ตั้ง "ลดการเคลื่อนไหว" จะเห็นเปลี่ยนทันที (กฎใน globals.css)
 */
export default function AppTemplate({ children }: { children: React.ReactNode }) {
  return <div className="animate-page-in">{children}</div>;
}
