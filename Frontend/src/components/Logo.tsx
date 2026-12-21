import { clsx } from "clsx";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={clsx("size-8", className)} aria-hidden>
      <rect width="32" height="32" rx="8" fill="var(--color-board-900)" />
      <path d="M4 17h6l3-7 5 13 3-6h7" fill="none" stroke="var(--color-copper)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="25" cy="17" r="2.6" fill="var(--color-paper)" />
    </svg>
  );
}

export function Logo({ dark = false, className }: { dark?: boolean; className?: string }) {
  return (
    <span className={clsx("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className={clsx("font-cond text-[21px] leading-none font-extrabold tracking-tight", dark ? "text-paper" : "text-ink")}>
        FixPulse<span className="text-copper"> BD</span>
      </span>
    </span>
  );
}
