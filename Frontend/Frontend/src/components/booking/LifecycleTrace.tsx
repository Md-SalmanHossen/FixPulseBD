import { clsx } from "clsx";
import { motion } from "motion/react";
import { Check, X } from "lucide-react";
import { LIFECYCLE, type StepState } from "@/lib/format";

/**
 * The 7-step lifecycle drawn as a copper trace on a circuit board.
 * Each step is a solder pad; the trace fills up to the current step.
 */
export function LifecycleTrace({
  states,
  dark = false,
  showWho = false,
  compact = false,
  className,
}: {
  states: StepState[];
  dark?: boolean;
  showWho?: boolean;
  compact?: boolean;
  className?: string;
}) {
  const lastLit = states.reduce((acc, s, i) => (s === "done" || s === "active" || s === "stopped" ? i : acc), 0);
  const fraction = lastLit / (LIFECYCLE.length - 1);
  const pad = compact ? 14 : 22;

  return (
    <div className={clsx("relative", className)}>
      {/* track */}
      <div
        className="absolute h-[3px] rounded-full"
        style={{
          left: `calc(100% / 14)`,
          right: `calc(100% / 14)`,
          top: pad / 2 - 1.5,
          background: dark ? "rgb(242 244 241 / 0.14)" : "var(--color-line)",
        }}
        aria-hidden
      >
        <motion.div
          className="h-full origin-left rounded-full bg-copper"
          initial={false}
          animate={{ scaleX: fraction }}
          transition={{ type: "spring", duration: 0.9, bounce: 0.1 }}
        />
      </div>

      <ol className="relative grid grid-cols-7">
        {LIFECYCLE.map((step, i) => {
          const s = states[i];
          return (
            <li key={step.key} className="flex flex-col items-center text-center" aria-current={s === "active" ? "step" : undefined}>
              <motion.span
                className={clsx(
                  "relative grid place-items-center rounded-full border-2",
                  s === "done" && "border-copper bg-copper text-board-950",
                  s === "active" && (dark ? "border-copper bg-board text-copper" : "border-copper bg-card text-copper"),
                  s === "todo" && (dark ? "border-paper/25 bg-board" : "border-line bg-card"),
                  s === "skipped" && (dark ? "border-dashed border-paper/25 bg-board" : "border-dashed border-faint/60 bg-paper"),
                  s === "stopped" && "border-bad bg-bad text-white",
                )}
                style={{ width: pad, height: pad }}
                initial={false}
                animate={{ scale: s === "active" ? 1.12 : 1 }}
                transition={{ type: "spring", duration: 0.5 }}
              >
                {s === "done" && !compact && <Check className="size-3" strokeWidth={3.5} />}
                {s === "stopped" && !compact && <X className="size-3" strokeWidth={3.5} />}
                {s === "active" && (
                  <>
                    <span className={clsx("rounded-full bg-copper", compact ? "size-1.5" : "size-2")} />
                    <span className="absolute inset-[-5px] animate-ping rounded-full border border-copper/50 motion-reduce:hidden" />
                  </>
                )}
              </motion.span>
              {!compact && (
                <>
                  <span
                    className={clsx(
                      "mt-2 font-cond text-[12.5px] leading-tight font-bold sm:text-[14px]",
                      dark ? (s === "todo" || s === "skipped" ? "text-paper/45" : "text-paper") : s === "todo" || s === "skipped" ? "text-faint" : "text-ink",
                      s === "skipped" && "line-through decoration-1",
                    )}
                  >
                    {step.label}
                  </span>
                  {showWho && (
                    <span className={clsx("mt-0.5 hidden text-[11.5px] sm:block", dark ? "text-paper/50" : "text-muted")}>{step.who}</span>
                  )}
                </>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
