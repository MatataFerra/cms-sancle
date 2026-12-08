import type { ReactNode } from "react";

import { CheckIcon, CloseIcon, ExclamationIcon } from "@/components/icons";
import { cn } from "@/lib/cn";

/** Building blocks for the legal texts, so both documents read the same. */

export function P({ children }: { children: ReactNode }) {
  return <p className="m-0">{children}</p>;
}

export function Ul({ children }: { children: ReactNode }) {
  return (
    <ul className="m-0 flex list-none flex-col gap-2.5 p-0 [&>li]:relative [&>li]:pl-5 [&>li]:before:absolute [&>li]:before:top-[0.7em] [&>li]:before:left-0.5 [&>li]:before:size-1.5 [&>li]:before:rounded-full [&>li]:before:bg-accent [&>li]:before:content-['']">
      {children}
    </ul>
  );
}

/** Lettered clauses (a, b, c…), the way the obligations of a contract are listed. */
export function Ol({ children }: { children: ReactNode }) {
  return (
    <ol className="m-0 flex list-[lower-alpha] flex-col gap-2.5 pl-6 marker:font-semibold marker:text-ink-3">
      {children}
    </ol>
  );
}

/** A defined term, the first time it's used. */
export function Term({ children }: { children: ReactNode }) {
  return <strong className="font-semibold text-ink">{children}</strong>;
}

const CALLOUT_TONE = {
  note: {
    box: "border-net-line bg-net-bg text-net-fg",
    icon: "bg-positive text-on-accent",
    Icon: CheckIcon,
  },
  warning: {
    box: "border-warning-line bg-warning-bg text-warning-fg",
    icon: "bg-warning-strong text-on-accent",
    Icon: ExclamationIcon,
  },
} as const;

/** A paragraph the reader must not miss. */
export function Callout({
  tone = "note",
  title,
  children,
}: {
  tone?: keyof typeof CALLOUT_TONE;
  title: string;
  children: ReactNode;
}) {
  const { box, icon, Icon } = CALLOUT_TONE[tone];
  return (
    <aside className={cn("flex gap-3.5 rounded-card-sm border p-4 sm:p-5", box)}>
      <span
        aria-hidden="true"
        className={cn("mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full", icon)}
      >
        <Icon size={14} />
      </span>
      <div className="flex min-w-0 flex-col gap-1.5 text-[15px] leading-relaxed">
        <p className="m-0 font-semibold">{title}</p>
        {children}
      </div>
    </aside>
  );
}

/** Two columns of yes / no: what we do with the data and what we never do. */
export function DoDont({ does, never }: { does: ReactNode[]; never: ReactNode[] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <List title="Lo que hacemos" items={does} positive />
      <List title="Lo que nunca hacemos" items={never} positive={false} />
    </div>
  );
}

function List({
  title,
  items,
  positive,
}: {
  title: string;
  items: ReactNode[];
  positive: boolean;
}) {
  const Icon = positive ? CheckIcon : CloseIcon;
  return (
    <div className="rounded-card-sm border border-line bg-card p-4 sm:p-5">
      <p className="m-0 mb-3 section-label text-ink-3">{title}</p>
      <ul className="m-0 flex list-none flex-col gap-2.5 p-0 text-[15px]">
        {items.map((item, i) => (
          // Static content: the order never changes.
          <li key={i} className="flex gap-2.5">
            <Icon
              size={16}
              className={cn("mt-1 shrink-0", positive ? "text-positive" : "text-danger")}
            />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A provider (or a data group): name, what it does, where. Cards rather than a table, so a
 *  phone never scrolls sideways. */
export function FactGrid({
  items,
}: {
  items: { name: string; detail: ReactNode; where?: string }[];
}) {
  return (
    <dl className="m-0 grid gap-3 sm:grid-cols-2">
      {items.map((item) => (
        <div
          key={item.name}
          className="flex flex-col gap-1 rounded-card-sm border border-line bg-card p-4"
        >
          <dt className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 font-semibold text-ink">
            {item.name}
            {item.where && (
              <span className="text-xs font-medium tracking-[0.04em] text-ink-3 uppercase">
                {item.where}
              </span>
            )}
          </dt>
          <dd className="m-0 text-[15px] leading-relaxed">{item.detail}</dd>
        </div>
      ))}
    </dl>
  );
}
