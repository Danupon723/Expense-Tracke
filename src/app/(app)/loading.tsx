/** แสดงระหว่างเปลี่ยนหน้าภายในแอป (ก่อน skeleton ของแต่ละหน้าจะมา) */
export default function Loading() {
  return (
    <div role="status" aria-live="polite" className="flex flex-col items-center justify-center gap-3 py-24 text-zinc-600">
      <span
        aria-hidden
        className="size-8 animate-spin rounded-full border-4 border-zinc-200 border-t-emerald-700 motion-reduce:animate-none"
      />
      <span>กำลังโหลด...</span>
    </div>
  );
}
