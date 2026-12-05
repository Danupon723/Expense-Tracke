// หมวดที่ใช้บ่อย — นับจากรายการล่าสุด (pure function)

export type FreqTx = { type: "income" | "expense"; category_id: string | null; occurred_on: string };

/**
 * id หมวดของประเภทนั้น เรียงจากใช้บ่อย → น้อย (เท่ากัน: ใช้ล่าสุดก่อน, แล้วตาม id ให้ผลคงที่)
 * ไม่รวมรายการที่ไม่ระบุหมวด
 */
export function frequentCategoryIds(transactions: FreqTx[], type: "income" | "expense", limit = 5): string[] {
  const stats = new Map<string, { count: number; last: string }>();
  for (const t of transactions) {
    if (t.type !== type || !t.category_id) continue;
    const s = stats.get(t.category_id) ?? { count: 0, last: "" };
    s.count += 1;
    if (t.occurred_on > s.last) s.last = t.occurred_on;
    stats.set(t.category_id, s);
  }
  return [...stats]
    .sort(([ia, a], [ib, b]) => b.count - a.count || (a.last < b.last ? 1 : a.last > b.last ? -1 : 0) || ia.localeCompare(ib))
    .slice(0, limit)
    .map(([id]) => id);
}

/** แยกหมวดเป็น "ใช้บ่อย" (ตามลำดับที่ให้มา เฉพาะที่ยังมีอยู่) และ "หมวดอื่นๆ" (คงลำดับเดิม) */
export function splitByFrequency<C extends { id: string }>(categories: C[], frequentIds: string[]): { frequent: C[]; rest: C[] } {
  const byId = new Map(categories.map((c) => [c.id, c]));
  const frequent = frequentIds.map((id) => byId.get(id)).filter((c): c is C => Boolean(c));
  const used = new Set(frequent.map((c) => c.id));
  return { frequent, rest: categories.filter((c) => !used.has(c.id)) };
}
