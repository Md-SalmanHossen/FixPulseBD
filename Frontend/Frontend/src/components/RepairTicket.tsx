import { clsx } from "clsx";
import { AnimatePresence, motion } from "motion/react";
import { Check, RotateCcw, X } from "lucide-react";
import { useState } from "react";
import { Avatar, Button } from "@/components/ui";
import { LifecycleTrace } from "@/components/booking/LifecycleTrace";
import { lifecycleState } from "@/lib/format";

type Decision = "waiting" | "approved" | "rejected";

/** The landing page's live demo of the approval gate. */
export function RepairTicket() {
  const [decision, setDecision] = useState<Decision>("waiting");
  const states =
    decision === "waiting" ? lifecycleState("AWAITING_APPROVAL")
    : decision === "approved" ? lifecycleState("APPROVED")
    : lifecycleState("ESTIMATE_REJECTED");

  return (
    <div className="w-full max-w-[440px]">
      <motion.div
        className="relative rotate-[-1.2deg] rounded-[var(--radius-tag)] bg-paper text-ink shadow-[0_30px_60px_-20px_rgb(0_0_0/0.55)]"
        initial={{ opacity: 0, y: 24, rotate: -4 }}
        animate={{ opacity: 1, y: 0, rotate: -1.2 }}
        transition={{ type: "spring", duration: 1, bounce: 0.25, delay: 0.15 }}
      >
        {/* punched hole */}
        <span className="absolute top-4 left-1/2 size-4 -translate-x-1/2 rounded-full bg-board shadow-[inset_0_2px_3px_rgb(0_0_0/0.4)]" aria-hidden />

        <div className="px-6 pt-10 pb-5">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-[13px] font-semibold text-muted">Repair ticket</span>
            <span className="font-semicond tnum text-[13px] font-semibold tracking-wide text-muted">FPB-20261219-7C2A</span>
          </div>
          <p className="mt-2 font-cond text-[32px] leading-none font-extrabold">Dell Inspiron 15</p>
          <p className="mt-1.5 text-[14px] text-muted">Laptop that won't boot. Screen stays black.</p>

          <div className="mt-5 rounded-xl border border-line bg-card p-4">
            <div className="flex items-center gap-2.5">
              <Avatar name="Raju Ahmed" size={28} />
              <span className="text-[13px]">
                <span className="font-semibold">Raju Ahmed</span>
                <span className="text-muted"> sent a diagnosis</span>
              </span>
            </div>
            <p className="mt-3 text-[14px] leading-relaxed">
              The SSD has failed and isn't detected. RAM and motherboard pass every test. Replace the 512 GB SSD and reinstall Windows.
            </p>
            <div className="mt-4 grid grid-cols-2 border-t border-line pt-3">
              <div>
                <p className="text-[12.5px] text-muted">Repair cost</p>
                <p className="font-cond tnum text-[30px] leading-tight font-extrabold">৳4,500</p>
              </div>
              <div className="border-l border-line pl-4">
                <p className="text-[12.5px] text-muted">Ready in</p>
                <p className="font-cond tnum text-[30px] leading-tight font-extrabold">3 days</p>
              </div>
            </div>
          </div>
        </div>

        {/* perforated tear line */}
        <div className="perforation-dark relative h-3" aria-hidden>
          <span className="absolute top-1/2 -left-2 size-4 -translate-y-1/2 rounded-full bg-board" />
          <span className="absolute top-1/2 -right-2 size-4 -translate-y-1/2 rounded-full bg-board" />
        </div>

        <div className="relative min-h-[92px] px-6 pt-4 pb-5">
          <AnimatePresence mode="wait" initial={false}>
            {decision === "waiting" ? (
              <motion.div key="ask" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
                <p className="text-[13px] text-muted">Nothing happens to your device until you decide.</p>
                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  <Button variant="danger" onClick={() => setDecision("rejected")} icon={<X className="size-4" />}>
                    Reject
                  </Button>
                  <Button variant="ok" onClick={() => setDecision("approved")} icon={<Check className="size-4" />}>
                    Approve
                  </Button>
                </div>
              </motion.div>
            ) : (
              <motion.div key="done" className="flex items-end justify-between gap-3" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35 }}>
                <p className="max-w-[24ch] text-[14px] font-medium">
                  {decision === "approved"
                    ? "Approved. Raju can start the repair now."
                    : "Rejected. The laptop comes back unrepaired, with nothing to pay."}
                </p>
                <button
                  onClick={() => setDecision("waiting")}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1 text-[13px] font-semibold text-muted hover:bg-ink/5 hover:text-ink"
                >
                  <RotateCcw className="size-3.5" /> Try again
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* rubber stamp */}
          <AnimatePresence>
            {decision !== "waiting" && (
              <motion.div
                key={decision}
                className={clsx(
                  "pointer-events-none absolute -top-16 right-5 rounded-lg border-[3px] px-3 py-1 font-cond text-[30px] leading-none font-black",
                  decision === "approved" ? "border-ok text-ok" : "border-bad text-bad",
                )}
                style={{ boxShadow: "inset 0 0 0 2px currentColor" }}
                initial={{ opacity: 0, scale: 2.2, rotate: -22 }}
                animate={{ opacity: 0.92, scale: 1, rotate: -12 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ type: "spring", duration: 0.45, bounce: 0.35 }}
              >
                {decision === "approved" ? "Approved" : "Rejected"}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      <div className="mt-8 px-1">
        <LifecycleTrace states={states} dark />
      </div>
    </div>
  );
}
