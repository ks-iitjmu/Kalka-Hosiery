import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Plain, dense building blocks for the dashboard. Deliberately not the
 * storefront's styling — this is a tool used daily, so it favours information
 * density over atmosphere.
 */

export function AdminHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h1 className="text-2xl font-medium text-ivory">{title}</h1>
        {description && <p className="mt-2 text-sm text-slate">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function AdminButton({
  href,
  variant = "primary",
  className,
  children,
  ...props
}: {
  href?: string;
  variant?: "primary" | "secondary" | "danger";
  className?: string;
  children: React.ReactNode;
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const classes = cn(
    "inline-flex h-10 items-center justify-center gap-2 rounded-[2px] px-4 text-sm font-medium transition-colors disabled:opacity-50 disabled:pointer-events-none",
    variant === "primary" && "bg-gold text-ink hover:bg-gold-light",
    variant === "secondary" &&
      "border border-line text-ivory hover:border-slate hover:bg-surface",
    variant === "danger" &&
      "border border-danger/40 text-danger hover:bg-danger/10",
    className,
  );

  if (href) {
    return (
      <Link href={href} className={classes}>
        {children}
      </Link>
    );
  }

  return (
    <button className={classes} {...props}>
      {children}
    </button>
  );
}

export function Panel({
  title,
  description,
  children,
  className,
}: {
  title?: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("border border-line bg-surface/40", className)}>
      {(title || description) && (
        <div className="border-b border-line px-5 py-4">
          {title && <h2 className="font-medium text-ivory">{title}</h2>}
          {description && (
            <p className="mt-1 text-sm text-slate">{description}</p>
          )}
        </div>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function Table({
  head,
  children,
  minWidth = "min-w-150",
}: {
  head: string[];
  children: React.ReactNode;
  minWidth?: string;
}) {
  return (
    <div className="overflow-x-auto border border-line">
      <table className={cn("w-full text-sm", minWidth)}>
        <thead className="bg-surface/60 text-left text-xs uppercase tracking-wider text-slate">
          <tr>
            {head.map((label) => (
              <th
                key={label}
                className={cn(
                  "px-4 py-3 font-medium",
                  // Trailing empty header = actions column, right-aligned
                  label === "" && "text-right",
                )}
              >
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  );
}

export function EmptyRow({
  colSpan,
  children,
}: {
  colSpan: number;
  children: React.ReactNode;
}) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-4 py-12 text-center text-sm text-slate">
        {children}
      </td>
    </tr>
  );
}

const PILL_TONES = {
  neutral: "border-line text-slate",
  gold: "border-gold/40 text-gold",
  green: "border-success/40 text-success",
  red: "border-danger/40 text-danger",
} as const;

export function Pill({
  tone = "neutral",
  children,
}: {
  tone?: keyof typeof PILL_TONES;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-block border px-2.5 py-1 text-[10px] uppercase tracking-wider",
        PILL_TONES[tone],
      )}
    >
      {children}
    </span>
  );
}
