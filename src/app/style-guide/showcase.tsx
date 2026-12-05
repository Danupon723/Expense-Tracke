"use client";

import { useEffect, useRef, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Select, Textarea } from "@/components/ui/field";
import { ExpenseIcon, IncomeIcon } from "@/components/ui/icons";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Skeleton, SkeletonRegion, SkeletonText } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { Modal } from "@/components/modal";
import { formatTHB } from "@/lib/format";

const SWATCHES: { group: string; items: { name: string; cls: string }[] }[] = [
  {
    group: "พื้นผิว / เส้น",
    items: [
      { name: "canvas", cls: "bg-canvas" },
      { name: "surface", cls: "bg-surface" },
      { name: "sunken", cls: "bg-sunken" },
      { name: "line", cls: "bg-line" },
      { name: "line-strong", cls: "bg-line-strong" },
    ],
  },
  {
    group: "ข้อความ",
    items: [
      { name: "ink", cls: "bg-ink" },
      { name: "ink-soft", cls: "bg-ink-soft" },
      { name: "ink-faint", cls: "bg-ink-faint" },
    ],
  },
  {
    group: "สีหลัก (คราม)",
    items: [
      { name: "brand-50", cls: "bg-brand-50" },
      { name: "brand-200", cls: "bg-brand-200" },
      { name: "brand-600", cls: "bg-brand-600" },
      { name: "brand-700", cls: "bg-brand-700" },
      { name: "brand-800", cls: "bg-brand-800" },
    ],
  },
  {
    group: "สื่อความหมาย",
    items: [
      { name: "income-600", cls: "bg-income-600" },
      { name: "expense-500", cls: "bg-expense-500" },
      { name: "warning-700", cls: "bg-warning-700" },
      { name: "danger-600", cls: "bg-danger-600" },
      { name: "info-800", cls: "bg-info-800" },
    ],
  },
];

/** วัดความกว้างจริงของ "1111111.11" กับ "8888888.88" — เท่ากัน = ฟอนต์รองรับ tabular-nums */
function DigitCheck() {
  const a = useRef<HTMLSpanElement>(null);
  const b = useRef<HTMLSpanElement>(null);
  const [result, setResult] = useState<string>("กำลังวัด…");
  useEffect(() => {
    document.fonts.ready.then(() => {
      const wa = a.current?.getBoundingClientRect().width ?? 0;
      const wb = b.current?.getBoundingClientRect().width ?? 0;
      setResult(Math.abs(wa - wb) < 0.5 ? `ตรงหลัก (กว้าง ${wa.toFixed(1)}px เท่ากัน)` : `ไม่ตรงหลัก (${wa.toFixed(1)} กับ ${wb.toFixed(1)}px)`);
    });
  }, []);
  return (
    <div>
      <p className="money text-xl font-semibold">
        <span ref={a} className="inline-block">1111111.11</span>
        <br />
        <span ref={b} className="inline-block">8888888.88</span>
      </p>
      <p data-testid="digit-check" className="mt-2 text-sm text-ink-soft">ตรวจ tabular-nums: {result}</p>
    </div>
  );
}

export function Showcase() {
  const toast = useToast();
  const [segment, setSegment] = useState<"all" | "income" | "expense">("all");
  const [dialog, setDialog] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader title="จานสี" description="ทุกค่าเป็น CSS variable — สลับธีมแล้วเปลี่ยนเอง" />
        <div className="space-y-3">
          {SWATCHES.map((g) => (
            <div key={g.group}>
              <p className="mb-1 text-xs font-medium text-ink-soft">{g.group}</p>
              <ul className="flex flex-wrap gap-2">
                {g.items.map((s) => (
                  <li key={s.name} className="w-20 text-center">
                    <span className={`block h-10 rounded-lg border border-line ${s.cls}`} />
                    <span className="mt-1 block text-xs text-ink-soft">{s.name}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <CardHeader title="ตัวอักษรและตัวเลข" description="Anuphan · ตัวเลขเงินใช้ tabular-nums ให้ตรงหลัก" />
        <p className="text-2xl font-semibold">สรุปเดือนธันวาคม 2569</p>
        <p className="mt-1 max-w-prose text-ink-soft">
          ค่าอาหาร ค่าเดินทาง และค่าใช้จ่ายประจำ ถูกรวมเป็นสตางค์ฝั่งเซิร์ฟเวอร์ แล้วแสดงเป็นบาทพร้อมหลักพัน
        </p>
        <div className="mt-4">
          <DigitCheck />
        </div>
        <ul className="money mt-4 divide-y divide-line rounded-xl border border-line text-right">
          {[
            ["เงินเดือน", 35000, true],
            ["ค่าเช่าห้อง", 8500.5, false],
            ["กาแฟ", 65, false],
            ["ขายของออนไลน์", 1234567.89, true],
          ].map(([name, amount, income]) => (
            <li key={String(name)} className="flex items-center justify-between gap-3 px-3 py-2">
              <span className="text-left font-sans">{String(name)}</span>
              <span className={`inline-flex items-center gap-1 font-semibold ${income ? "text-income-700" : "text-expense-600"}`}>
                {income ? <IncomeIcon /> : <ExpenseIcon />}
                <span className="sr-only">{income ? "รายรับ" : "รายจ่าย"}</span>
                {income ? "+" : "−"}
                {formatTHB(Number(amount))}
              </span>
            </li>
          ))}
        </ul>
      </Card>

      <Card>
        <CardHeader title="ปุ่ม" />
        <div className="flex flex-wrap items-center gap-2">
          <Button>บันทึกรายการ</Button>
          <Button variant="secondary">ยกเลิก</Button>
          <Button variant="ghost">ดูทั้งหมด</Button>
          <Button variant="danger">ลบรายการ</Button>
          <Button disabled>ใช้ไม่ได้</Button>
          <Button
            loading={busy}
            onClick={() => {
              setBusy(true);
              setTimeout(() => setBusy(false), 1800);
            }}
          >
            {busy ? "กำลังบันทึก" : "ลองกดให้โหลด"}
          </Button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button size="sm">เล็ก</Button>
          <Button size="md">กลาง</Button>
          <Button size="lg">ใหญ่</Button>
          <a href="#main" className={buttonClass({ variant: "secondary" })}>
            ลิงก์หน้าตาเป็นปุ่ม
          </a>
        </div>
      </Card>

      <Card>
        <CardHeader title="ช่องกรอก" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="จำนวนเงิน (บาท)" inputMode="decimal" numeric defaultValue="1,250.00" hint="ใส่ได้สูงสุด 2 ตำแหน่งทศนิยม" />
          <Input label="วันที่" type="date" defaultValue="2026-12-05" />
          <Select label="หมวดหมู่" defaultValue="food">
            <option value="food">อาหาร</option>
            <option value="travel">เดินทาง</option>
          </Select>
          <Input label="ชื่อรายการ" required error="กรุณากรอกชื่อรายการ" />
          <div className="sm:col-span-2">
            <Textarea label="หมายเหตุ" placeholder="เช่น หารกับเพื่อน 3 คน" />
          </div>
          <Input label="ช่องที่ปิดไว้" disabled defaultValue="แก้ไขไม่ได้" />
        </div>
      </Card>

      <Card>
        <CardHeader title="ป้ายสถานะ" description="มีไอคอนและข้อความทุกอัน — ไม่ใช้สีอย่างเดียว" />
        <div className="flex flex-wrap gap-2">
          <Badge>ทั่วไป</Badge>
          <Badge tone="brand">ประจำ</Badge>
          <Badge tone="income">รายรับ</Badge>
          <Badge tone="expense">รายจ่าย</Badge>
          <Badge tone="success">อยู่ในงบ</Badge>
          <Badge tone="warning">ใกล้เต็มงบ</Badge>
          <Badge tone="danger">เกินงบ</Badge>
          <Badge tone="info">กำลังซิงก์</Badge>
        </div>
      </Card>

      <Card>
        <CardHeader title="ตัวเลือกแบบแบ่งส่วน" description="ใช้ลูกศรซ้าย/ขวาเลือกได้" />
        <SegmentedControl
          label="ประเภทรายการ"
          value={segment}
          onChange={setSegment}
          options={[
            { value: "all", label: "ทั้งหมด" },
            { value: "income", label: "รายรับ", icon: <IncomeIcon /> },
            { value: "expense", label: "รายจ่าย", icon: <ExpenseIcon /> },
          ]}
        />
      </Card>

      <Card>
        <CardHeader title="กล่องโต้ตอบ / ยืนยัน / แจ้งเตือน" />
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setDialog(true)}>เปิดกล่องโต้ตอบ</Button>
          <Button variant="danger" onClick={() => setConfirm(true)}>ลบรายการ…</Button>
          <Button variant="secondary" onClick={() => toast.show({ tone: "success", title: "บันทึกรายการแล้ว", description: "ค่ากาแฟ ฿65.00" })}>แจ้งสำเร็จ</Button>
          <Button variant="secondary" onClick={() => toast.show({ tone: "danger", title: "บันทึกไม่สำเร็จ", description: "ตรวจสอบอินเทอร์เน็ตแล้วลองอีกครั้ง" })}>แจ้งผิดพลาด</Button>
          <Button variant="secondary" onClick={() => toast.show({ tone: "warning", title: "ใช้งบอาหารไป 90% แล้ว" })}>แจ้งเตือน</Button>
          <Button variant="secondary" onClick={() => toast.show({ tone: "info", title: "ข้อมูลล่าสุดเมื่อสักครู่" })}>แจ้งข้อมูล</Button>
        </div>
        <Modal open={dialog} title="เพิ่มรายการ" description="กรอกอย่างน้อยจำนวนเงินและวันที่" onClose={() => setDialog(false)}>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              setDialog(false);
              toast.show({ tone: "success", title: "บันทึกรายการแล้ว" });
            }}
          >
            <Input label="จำนวนเงิน (บาท)" inputMode="decimal" numeric autoFocus />
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setDialog(false)}>ยกเลิก</Button>
              <Button type="submit">บันทึกรายการ</Button>
            </div>
          </form>
        </Modal>
        <ConfirmDialog
          open={confirm}
          title="ลบรายการนี้?"
          description="กาแฟ ฿65.00 วันที่ 5 ธ.ค. 2569 จะถูกลบถาวร กู้คืนไม่ได้"
          confirmLabel="ลบรายการ"
          loading={busy}
          onCancel={() => setConfirm(false)}
          onConfirm={() => {
            setBusy(true);
            setTimeout(() => {
              setBusy(false);
              setConfirm(false);
              toast.show({ tone: "success", title: "ลบรายการแล้ว" });
            }, 900);
          }}
        />
      </Card>

      <Card>
        <CardHeader title="Skeleton" description="ระหว่างโหลดข้อมูล" />
        <SkeletonRegion>
          <div className="flex items-center gap-3">
            <Skeleton className="size-10 rounded-full" />
            <div className="flex-1">
              <Skeleton className="h-5 w-1/2" />
              <Skeleton className="mt-2 h-4 w-1/3" />
            </div>
          </div>
          <SkeletonText className="mt-4" lines={3} />
        </SkeletonRegion>
      </Card>

      <EmptyState
        title="ยังไม่มีรายการเดือนนี้"
        description="บันทึกรายรับหรือรายจ่ายแรก แล้วสรุปและกราฟจะปรากฏที่นี่"
        action={<Button>เพิ่มรายการแรก</Button>}
      />
    </div>
  );
}
