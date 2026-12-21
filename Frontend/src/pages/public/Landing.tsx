import { useQuery } from "@tanstack/react-query";
import { clsx } from "clsx";
import { Banknote, MapPin, ScrollText, Star } from "lucide-react";
import { Link } from "react-router";
import { Logo } from "@/components/Logo";
import { RepairTicket } from "@/components/RepairTicket";
import { DeviceIcon } from "@/components/booking/bits";
import { Avatar, Button, Skeleton } from "@/components/ui";
import { qk } from "@/hooks/queries";
import { reviewsApi } from "@/lib/api/services";
import { useAuth } from "@/lib/auth";
import { LIFECYCLE, ROLE_HOME } from "@/lib/format";

const STEP_COPY: Record<string, string> = {
  book: "Tell us the device, the problem and when to collect it. Add photos if you have them.",
  pickup: "A FixPulse staff member collects it from your door and seals it in a tagged bag.",
  diagnose: "A verified technician inspects it and writes down what's wrong, what the repair needs and what it costs.",
  approve: "You read the report, talk to the technician on a video call if you want, then approve or reject.",
  repair: "Work starts only after you approve. The technician's progress notes show up on your booking.",
  pay: "The invoice is the price you approved. Pay with bKash, Nagad, card or cash on delivery.",
  deliver: "The device comes back to your door, and you can rate the service.",
};

const COMPARE = [
  ["The price goes up after the work has started.", "You approve a fixed estimate first, and the invoice uses that same amount."],
  ["You can't tell which parts were replaced.", "The diagnosis report records what is broken and exactly what the repair will change."],
  ["You keep calling the shop to ask for updates.", "Every status change is logged with the time and the person who made it."],
] as const;

export default function Landing() {
  const { user } = useAuth();
  const reviews = useQuery({ queryKey: qk.publicReviews, queryFn: () => reviewsApi.listPublic({ limit: 3 }) });
  const primaryTo = user ? (user.role === "CUSTOMER" ? "/app/repairs/new" : ROLE_HOME[user.role]) : "/register";

  return (
    <div className="min-h-dvh bg-paper">
      {/* ───────── Hero ───────── */}
      <header className="board-texture relative overflow-hidden text-paper">
        <nav className="mx-auto flex max-w-[1200px] items-center justify-between px-5 py-5 sm:px-8">
          <Logo dark />
          <div className="flex items-center gap-1 sm:gap-2">
            <a href="#how" className="hidden rounded-lg px-3 py-2 text-sm font-medium text-paper/75 hover:text-paper md:block">
              How it works
            </a>
            <a href="#reviews" className="hidden rounded-lg px-3 py-2 text-sm font-medium text-paper/75 hover:text-paper md:block">
              Reviews
            </a>
            {user ? (
              <Link to={ROLE_HOME[user.role]}>
                <Button variant="copper" size="sm">Open dashboard</Button>
              </Link>
            ) : (
              <>
                <Link to="/login" className="rounded-lg px-3 py-2 text-sm font-semibold text-paper hover:bg-paper/10">
                  Sign in
                </Link>
                <Link to="/register" className="hidden sm:block">
                  <Button variant="copper" size="sm">Book a repair</Button>
                </Link>
              </>
            )}
          </div>
        </nav>

        <div className="mx-auto grid max-w-[1200px] items-center gap-14 px-5 pt-10 pb-20 sm:px-8 lg:grid-cols-[1.1fr_1fr] lg:gap-10 lg:pt-16 lg:pb-28">
          <div>
            <h1 className="font-cond text-[56px] leading-[0.9] font-black tracking-[-0.015em] sm:text-[76px] lg:text-[92px]">
              No repair starts until you say yes.
            </h1>
            <p className="mt-7 max-w-[46ch] text-[17px] leading-relaxed text-paper/75">
              Book a doorstep pickup for your phone, laptop or TV. A verified technician sends you the diagnosis, the price and the repair time.
              Nothing is opened up, swapped or charged until you approve it.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link to={primaryTo}>
                <Button variant="copper" size="lg">Book a repair</Button>
              </Link>
              <Link to={user ? ROLE_HOME[user.role] : "/login"}>
                <Button size="lg" className="border border-paper/25 bg-transparent text-paper hover:bg-paper/10">
                  Track my repair
                </Button>
              </Link>
            </div>
            <ul className="mt-12 grid max-w-[560px] gap-4 text-[14px] text-paper/70 sm:grid-cols-3">
              <li className="flex gap-2.5">
                <MapPin className="mt-0.5 size-4 shrink-0 text-copper" /> Pickup and delivery to your door
              </li>
              <li className="flex gap-2.5">
                <Banknote className="mt-0.5 size-4 shrink-0 text-copper" /> bKash, Nagad, card or cash
              </li>
              <li className="flex gap-2.5">
                <ScrollText className="mt-0.5 size-4 shrink-0 text-copper" /> Every step on record
              </li>
            </ul>
          </div>

          <div className="flex justify-center lg:justify-end">
            <RepairTicket />
          </div>
        </div>
      </header>

      {/* ───────── How it works ───────── */}
      <section id="how" className="mx-auto max-w-[1200px] scroll-mt-6 px-5 py-24 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
          <div className="lg:sticky lg:top-10 lg:self-start">
            <h2 className="font-cond text-[44px] leading-[0.95] font-extrabold sm:text-[56px]">Seven steps, and you see every one.</h2>
            <p className="mt-5 max-w-[40ch] text-[16px] text-muted">
              Your booking moves through the same seven steps every time. Step four is the gate: the repair can't begin until you approve the estimate.
            </p>
          </div>
          <ol className="border-t border-line">
            {LIFECYCLE.map((s, i) => {
              const gate = s.key === "approve";
              return (
                <li
                  key={s.key}
                  className={clsx(
                    "grid grid-cols-[56px_1fr] gap-4 border-b border-line py-6 sm:grid-cols-[72px_1fr_120px]",
                    gate && "-mx-4 rounded-2xl border-b-0 bg-board px-4 text-paper sm:-mx-6 sm:px-6",
                  )}
                >
                  <span className={clsx("font-cond tnum text-[40px] leading-none font-black", gate ? "text-copper" : "text-board/25")}>{i + 1}</span>
                  <div>
                    <h3 className="font-cond text-[24px] leading-tight font-extrabold">{s.label}</h3>
                    <p className={clsx("mt-1.5 max-w-[52ch] text-[15px]", gate ? "text-paper/75" : "text-muted")}>{STEP_COPY[s.key]}</p>
                  </div>
                  <span className={clsx("col-start-2 text-[13px] font-semibold sm:col-start-3 sm:pt-2 sm:text-right", gate ? "text-copper-300" : "text-muted")}>
                    {s.who === "You" ? "You" : s.who === "Staff" ? "Pickup staff" : "Technician"}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* ───────── Comparison ───────── */}
      <section className="border-y border-line bg-card">
        <div className="mx-auto max-w-[1200px] px-5 py-24 sm:px-8">
          <h2 className="max-w-[18ch] font-cond text-[44px] leading-[0.95] font-extrabold sm:text-[56px]">What changes compared with a repair shop</h2>
          <div className="mt-12 grid sm:grid-cols-2">
            <p className="hidden pb-3 text-[13px] font-semibold text-muted sm:block">At a typical repair shop</p>
            <p className="hidden pb-3 pl-8 text-[13px] font-semibold text-board sm:block">With FixPulse BD</p>
            {COMPARE.map(([before, after]) => (
              <div key={before} className="contents">
                <p className="border-t border-line py-6 pr-8 text-[18px] text-muted line-through decoration-bad/40 decoration-2">{before}</p>
                <p className="border-t border-line py-6 font-semicond text-[19px] font-semibold sm:border-l sm:pl-8">{after}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ───────── Reviews ───────── */}
      <section id="reviews" className="mx-auto max-w-[1200px] scroll-mt-6 px-5 py-24 sm:px-8">
        <h2 className="font-cond text-[44px] leading-[0.95] font-extrabold sm:text-[56px]">From people who used it</h2>
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {reviews.isLoading &&
            Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-56 rounded-2xl" />)}
          {reviews.data?.items.map((r) => (
            <figure key={r.id} className="flex flex-col rounded-2xl border border-line bg-card p-6">
              <div className="flex gap-0.5 text-copper" aria-label={`${r.rating} out of 5`}>
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className={clsx("size-4", i < r.rating ? "fill-copper" : "text-line")} />
                ))}
              </div>
              <blockquote className="mt-4 flex-1 text-[16px] leading-relaxed">“{r.comment}”</blockquote>
              <figcaption className="mt-6 flex items-center gap-3 border-t border-line pt-4">
                <Avatar name={r.customer?.name} size={36} />
                <span className="min-w-0 text-[13.5px]">
                  <span className="block font-semibold">{r.customer?.name}</span>
                  <span className="flex items-center gap-1.5 text-muted">
                    <DeviceIcon category={r.booking?.category?.name} className="size-3.5" />
                    {r.booking?.brand} {r.booking?.model}
                  </span>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* ───────── Closing ───────── */}
      <section className="board-texture text-paper">
        <div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-8 px-5 py-16 sm:px-8 md:flex-row md:items-center">
          <div>
            <h2 className="font-cond text-[40px] leading-[0.95] font-extrabold sm:text-[52px]">Something broken at home?</h2>
            <p className="mt-3 text-paper/70">Booking takes two minutes. You'll see the price before anything happens.</p>
          </div>
          <Link to={primaryTo}>
            <Button variant="copper" size="lg">Book a repair</Button>
          </Link>
        </div>
        <footer className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 border-t border-paper/10 px-5 py-7 text-[13px] text-paper/55 sm:px-8">
          <Logo dark className="scale-90 origin-left" />
          <p>Team Fixer, United International University. CSE 3422 Software Engineering Lab.</p>
        </footer>
      </section>
    </div>
  );
}
