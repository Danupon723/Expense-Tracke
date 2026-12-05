import { Suspense } from "react";

import { BottomNav } from "@/components/bottom-nav";
import { QuickAddLoader } from "@/components/quick-add/quick-add-loader";
import { Sidebar } from "@/components/sidebar";
import { TopBar } from "@/components/top-bar";

/**
 * layout ร่วมของทุกหน้าที่ต้อง login
 * เดสก์ท็อป: sidebar ซ้าย + แถบบน + เนื้อหา · มือถือ: แถบบน + เนื้อหา + bottom navigation
 */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex flex-1 flex-col lg:pl-64">
      <Sidebar />
      <TopBar />
      <main
        id="main"
        tabIndex={-1}
        className="mx-auto w-full max-w-6xl flex-1 px-gutter pb-[calc(9rem+env(safe-area-inset-bottom))] pt-6 outline-none sm:pt-8 lg:pb-12"
      >
        {children}
      </main>
      <BottomNav />
      <Suspense fallback={null}>
        <QuickAddLoader />
      </Suspense>
    </div>
  );
}
