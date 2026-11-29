// ค่าเหล่านี้เป็น public (URL + publishable key) ใช้ได้ทั้ง client และ server
// ห้ามเพิ่ม service_role / secret key ในไฟล์นี้หรือในตัวแปร NEXT_PUBLIC_*
export function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY — copy .env.example to .env.local and fill in the values.",
    );
  }

  return { url, key };
}
