import type { ReactNode } from "react";
import { Link } from "react-router";
import { Logo } from "@/components/Logo";
import { LifecycleTrace } from "@/components/booking/LifecycleTrace";
import { lifecycleState } from "@/lib/format";

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: ReactNode; children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <aside className="board-texture relative hidden flex-col justify-between p-10 text-paper lg:flex xl:p-14">
        <Link to="/" aria-label="FixPulse BD home">
          <Logo dark />
        </Link>
        <div>
          <p className="max-w-[13ch] font-cond text-[64px] leading-[0.92] font-black xl:text-[76px]">See the price before the screwdriver.</p>
          <p className="mt-6 max-w-[42ch] text-paper/70">
            Every FixPulse repair waits for your approval. You'll find the diagnosis, the estimate and the full history of your device on your dashboard.
          </p>
        </div>
        <LifecycleTrace states={lifecycleState("AWAITING_APPROVAL")} dark className="max-w-[520px]" />
      </aside>

      <main className="flex flex-col px-5 py-8 sm:px-10">
        <Link to="/" className="lg:hidden" aria-label="FixPulse BD home">
          <Logo />
        </Link>
        <div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center py-10">
          <h1 className="font-cond text-[40px] leading-none font-extrabold">{title}</h1>
          <p className="mt-2 text-muted">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </main>
    </div>
  );
}
