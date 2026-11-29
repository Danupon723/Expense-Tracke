import { AppHeader } from "@/components/app-header";

/** layout ร่วมของทุกหน้าที่ต้อง login: navbar + พื้นที่เนื้อหาความกว้างเดียวกัน */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex flex-1 flex-col bg-zinc-50">
      <AppHeader />
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 outline-none sm:py-8">
        {children}
      </main>
    </div>
  );
}
