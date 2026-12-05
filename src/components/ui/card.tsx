import type { HTMLAttributes, ReactNode } from "react";

import { cn } from "@/lib/cn";

/** พื้นผิวการ์ด: เส้นขอบบาง + เงาสองชั้น (token shadow-card) */
export function Card({
  className,
  padded = true,
  as: Tag = "div",
  lift = false,
  ...rest
}: HTMLAttributes<HTMLElement> & { padded?: boolean; as?: "div" | "section"; /** ยกขึ้นเล็กน้อยตอน hover */ lift?: boolean }) {
  return (
    <Tag
      className={cn("rounded-2xl border border-line bg-surface shadow-card", padded && "p-card", lift && "lift", className)}
      {...rest}
    />
  );
}

export function CardHeader({
  title,
  description,
  action,
  as: Heading = "h2",
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  as?: "h2" | "h3";
}) {
  return (
    <div className="mb-4 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <Heading className="text-lg font-semibold text-ink">{title}</Heading>
        {description && <p className="mt-0.5 text-sm text-ink-soft">{description}</p>}
      </div>
      {action}
    </div>
  );
}
