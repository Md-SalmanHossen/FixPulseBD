import { clsx } from "clsx";
import { motion } from "motion/react";
import { Check, CheckCheck, CircleAlert, MapPin, PackageCheck, Play, Send, Star, Truck, Video, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Badge, Button, Field, Input, Modal, Select, Textarea } from "@/components/ui";
import { useAction, usePeople } from "@/hooks/queries";
import {
  bookingsApi,
  deliveriesApi,
  diagnosesApi,
  invoicesApi,
  pickupsApi,
  repairsApi,
  reviewsApi,
} from "@/lib/api/services";
import type { BookingDetail, PaymentMethod, User } from "@/lib/api/types";
import { money, PAYMENT_METHOD } from "@/lib/format";

/* A highlighted panel for "what you can do now". */
export function NextStep({ title, children, tone = "copper" }: { title: string; children: ReactNode; tone?: "copper" | "warn" }) {
  return (
    <motion.section
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className={clsx("rounded-2xl border bg-card p-5", tone === "warn" ? "border-warn/40 shadow-[inset_4px_0_0_var(--color-warn)]" : "border-copper/40 shadow-[inset_4px_0_0_var(--color-copper)]")}
    >
      <h2 className="font-semicond text-[18px] font-bold">{title}</h2>
      <div className="mt-3">{children}</div>
    </motion.section>
  );
}

function Waiting({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-dashed border-line bg-card/60 px-5 py-4 text-[14.5px] text-muted">
      <CircleAlert className="mt-0.5 size-4 shrink-0 text-faint" />
      <p>{children}</p>
    </div>
  );
}

/* ───────────────────────── Admin ───────────────────────── */
function AssignPerson({
  role,
  label,
  cta,
  onAssign,
  pending,
  withNote = true,
}: {
  role: "STAFF" | "TECHNICIAN";
  label: string;
  cta: string;
  onAssign: (id: string, note?: string) => void;
  pending: boolean;
  withNote?: boolean;
}) {
  const people = usePeople(role);
  const [id, setId] = useState("");
  const [note, setNote] = useState("");
  return (
    <form
      className={clsx("grid gap-3", withNote ? "sm:grid-cols-[1fr_1fr_auto]" : "sm:grid-cols-[1fr_auto]", "sm:items-end")}
      onSubmit={(e) => {
        e.preventDefault();
        if (id) onAssign(id, note.trim() || undefined);
      }}
    >
      <Field label={label} htmlFor="assignee">
        <Select id="assignee" value={id} onChange={(e) => setId(e.target.value)} disabled={people.isLoading}>
          <option value="">{people.isLoading ? "Loading…" : "Choose a person"}</option>
          {people.data?.map((p: User) => (
            <option key={p.id} value={p.id}>
              {p.name}
              {p.phone ? ` (${p.phone})` : ""}
            </option>
          ))}
        </Select>
      </Field>
      {withNote && (
        <Field label="Note for them" htmlFor="assign-note">
          <Input id="assign-note" placeholder="Optional" value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
      )}
      <Button type="submit" disabled={!id} loading={pending}>
        {cta}
      </Button>
    </form>
  );
}

export function AdminActions({ b }: { b: BookingDetail }) {
  const assignPickup = useAction(pickupsApi.assign, "Pickup assigned");
  const assignTech = useAction((v: { id: string; technicianId: string }) => bookingsApi.assignTechnician(v.id, v.technicianId), "Technician assigned");
  const assignDelivery = useAction(deliveriesApi.assign, "Delivery assigned");

  switch (b.status) {
    case "PENDING":
      return (
        <NextStep title="Schedule the pickup">
          <p className="mb-4 text-[14px] text-muted">The customer would like it collected on their preferred date. Choose who goes.</p>
          <AssignPerson role="STAFF" label="Pickup staff" cta="Assign pickup" pending={assignPickup.isPending} onAssign={(staffId, note) => assignPickup.mutate({ bookingId: b.id, staffId, note })} />
        </NextStep>
      );
    case "DEVICE_COLLECTED":
      return (
        <NextStep title="Assign a technician">
          <p className="mb-4 text-[14px] text-muted">The device is at the service centre. The technician will inspect it and send the customer an estimate.</p>
          <AssignPerson role="TECHNICIAN" label="Technician" cta="Assign technician" withNote={false} pending={assignTech.isPending} onAssign={(technicianId) => assignTech.mutate({ id: b.id, technicianId })} />
        </NextStep>
      );
    case "REPAIRED":
    case "ESTIMATE_REJECTED":
      return (
        <NextStep title={b.status === "REPAIRED" ? "Send the device back" : "Return the device unrepaired"}>
          <p className="mb-4 text-[14px] text-muted">
            {b.status === "REPAIRED"
              ? "The repair is done and the invoice is ready. Choose who delivers it."
              : "The customer rejected the estimate, so there is nothing to pay. Choose who returns it."}
          </p>
          <AssignPerson role="STAFF" label="Delivery staff" cta="Assign delivery" pending={assignDelivery.isPending} onAssign={(staffId, note) => assignDelivery.mutate({ bookingId: b.id, staffId, note })} />
        </NextStep>
      );
    case "PICKUP_ASSIGNED":
      return <Waiting>Waiting for {b.pickup?.staff?.name ?? "the pickup staff"} to collect the device.</Waiting>;
    case "DIAGNOSING":
      return <Waiting>Waiting for {b.technician?.name ?? "the technician"} to send the diagnosis.</Waiting>;
    case "AWAITING_APPROVAL":
      return <Waiting>Waiting for the customer to approve or reject the estimate.</Waiting>;
    case "APPROVED":
    case "REPAIRING":
      return <Waiting>{b.technician?.name ?? "The technician"} is handling the repair.</Waiting>;
    case "DELIVERY_ASSIGNED":
      return <Waiting>{b.delivery?.staff?.name ?? "Delivery staff"} is bringing the device back.</Waiting>;
    default:
      return null;
  }
}

/* ───────────────────────── Technician ───────────────────────── */
function DiagnosisForm({ b }: { b: BookingDetail }) {
  const submit = useAction(diagnosesApi.submit, "Diagnosis sent to the customer");
  const [f, setF] = useState({ findings: "", repairDescription: "", estimatedCost: "", estimatedDurationDays: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }));

  return (
    <NextStep title="Send your diagnosis">
      <p className="mb-4 text-[14px] text-muted">The customer sees exactly this and must approve it before you can start. Be specific about parts.</p>
      <form
        className="space-y-4"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          const err: Record<string, string> = {};
          if (f.findings.trim().length < 5) err.findings = "Describe what you found";
          if (f.repairDescription.trim().length < 5) err.repairDescription = "Describe what you'll do";
          if (!(Number(f.estimatedCost) >= 0) || f.estimatedCost === "") err.estimatedCost = "Enter the cost in taka";
          if (!Number.isInteger(Number(f.estimatedDurationDays)) || Number(f.estimatedDurationDays) < 1) err.estimatedDurationDays = "Whole days, at least 1";
          setErrors(err);
          if (Object.keys(err).length) return;
          submit.mutate({
            bookingId: b.id,
            findings: f.findings.trim(),
            repairDescription: f.repairDescription.trim(),
            estimatedCost: Number(f.estimatedCost),
            estimatedDurationDays: Number(f.estimatedDurationDays),
          });
        }}
      >
        <Field label="What's wrong" htmlFor="findings" error={errors.findings}>
          <Textarea id="findings" rows={3} placeholder="e.g. The SSD has failed and isn't detected in BIOS." value={f.findings} onChange={set("findings")} invalid={!!errors.findings} />
        </Field>
        <Field label="What the repair involves" htmlFor="repair" error={errors.repairDescription}>
          <Textarea id="repair" rows={3} placeholder="e.g. Replace the 512 GB NVMe SSD and reinstall Windows." value={f.repairDescription} onChange={set("repairDescription")} invalid={!!errors.repairDescription} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Cost (৳)" htmlFor="cost" error={errors.estimatedCost}>
            <Input id="cost" type="number" min={0} inputMode="numeric" placeholder="4500" value={f.estimatedCost} onChange={set("estimatedCost")} invalid={!!errors.estimatedCost} />
          </Field>
          <Field label="Time needed (days)" htmlFor="days" error={errors.estimatedDurationDays}>
            <Input id="days" type="number" min={1} inputMode="numeric" placeholder="3" value={f.estimatedDurationDays} onChange={set("estimatedDurationDays")} invalid={!!errors.estimatedDurationDays} />
          </Field>
        </div>
        <Button type="submit" loading={submit.isPending} icon={<Send className="size-4" />}>
          Send to customer
        </Button>
      </form>
    </NextStep>
  );
}

function RepairWork({ b }: { b: BookingDetail }) {
  const repairId = b.repair!.id;
  const add = useAction((note: string) => repairsApi.addProgress(repairId, note), "Progress note added");
  const complete = useAction((note?: string) => repairsApi.complete(repairId, note), (r) => `Repair completed. Invoice ${r.invoice.invoiceNumber} created.`);
  const [note, setNote] = useState("");
  const [open, setOpen] = useState(false);
  const [finalNote, setFinalNote] = useState("");

  return (
    <NextStep title="Repair in progress">
      <form
        className="flex flex-col gap-2 sm:flex-row"
        onSubmit={(e) => {
          e.preventDefault();
          if (note.trim().length >= 3) add.mutate(note.trim(), { onSuccess: () => setNote("") });
        }}
      >
        <Input aria-label="Progress note" placeholder="Add a progress note the customer can read" value={note} onChange={(e) => setNote(e.target.value)} />
        <Button type="submit" variant="secondary" disabled={note.trim().length < 3} loading={add.isPending}>
          Add note
        </Button>
      </form>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <p className="text-[13.5px] text-muted">Completing creates an invoice for {money(b.diagnosis?.estimatedCost)}, the approved amount.</p>
        <Button variant="ok" icon={<CheckCheck className="size-4" />} onClick={() => setOpen(true)}>
          Mark repair complete
        </Button>
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="Mark this repair complete?" description="The booking moves to Repaired and the invoice is created. You can't add notes after this.">
        <Field label="Final note" htmlFor="final-note" hint="Optional, e.g. how you tested it">
          <Textarea id="final-note" rows={3} value={finalNote} onChange={(e) => setFinalNote(e.target.value)} />
        </Field>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setOpen(false)}>Keep working</Button>
          <Button variant="ok" loading={complete.isPending} onClick={() => complete.mutate(finalNote.trim() || undefined, { onSuccess: () => setOpen(false) })}>
            Complete repair
          </Button>
        </div>
      </Modal>
    </NextStep>
  );
}

export function TechnicianActions({ b }: { b: BookingDetail }) {
  const start = useAction(repairsApi.start, "Repair started");
  switch (b.status) {
    case "DIAGNOSING":
      return <DiagnosisForm b={b} />;
    case "AWAITING_APPROVAL":
      return <Waiting>Your estimate is with the customer. You can start once they approve it.</Waiting>;
    case "APPROVED":
      return (
        <NextStep title="The customer approved your estimate">
          <p className="mb-4 text-[14px] text-muted">
            They agreed to {money(b.diagnosis?.estimatedCost)} and {b.diagnosis?.estimatedDurationDays} days. Start when you begin work.
          </p>
          <Button loading={start.isPending} onClick={() => start.mutate(b.id)} icon={<Play className="size-4" />}>
            Start repair
          </Button>
        </NextStep>
      );
    case "REPAIRING":
      return b.repair ? <RepairWork b={b} /> : null;
    case "ESTIMATE_REJECTED":
      return <Waiting>The customer rejected the estimate. The device will be returned without repair.</Waiting>;
    default:
      return null;
  }
}

/* ───────────────────────── Staff ───────────────────────── */
function FailedAttempt({ onSubmit, pending, label }: { onSubmit: (note: string) => void; pending: boolean; label: string }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  return (
    <>
      <Button variant="danger" onClick={() => setOpen(true)} icon={<X className="size-4" />}>
        {label}
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title={label} description="Say what happened so the office can rearrange it.">
        <Textarea aria-label="What happened" rows={3} placeholder="e.g. Customer not at home, phone switched off" value={note} onChange={(e) => setNote(e.target.value)} />
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setOpen(false)}>Back</Button>
          <Button variant="danger" loading={pending} onClick={() => { onSubmit(note.trim()); setOpen(false); }}>
            Save failed attempt
          </Button>
        </div>
      </Modal>
    </>
  );
}

export function PaymentRecorder({ invoiceId, amount, defaultMethod = "CASH" }: { invoiceId: string; amount: string; defaultMethod?: PaymentMethod }) {
  const pay = useAction((m: PaymentMethod) => invoicesApi.recordPayment(invoiceId, m), "Payment recorded");
  const [method, setMethod] = useState<PaymentMethod>(defaultMethod);
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
      <Field label={`Collect ${money(amount)} by`} htmlFor="pay-method" className="flex-1">
        <Select id="pay-method" value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
          {(Object.keys(PAYMENT_METHOD) as PaymentMethod[]).map((m) => (
            <option key={m} value={m}>{PAYMENT_METHOD[m]}</option>
          ))}
        </Select>
      </Field>
      <Button loading={pay.isPending} onClick={() => pay.mutate(method)}>Record payment</Button>
    </div>
  );
}

export function StaffActions({ b, me }: { b: BookingDetail; me: string }) {
  const p = b.pickup;
  const d = b.delivery;
  const pickupStatus = useAction((v: { status: "ON_THE_WAY" | "FAILED"; note?: string }) => pickupsApi.setStatus(p!.id, v), (r) => (r.status === "FAILED" ? "Failed attempt saved" : "Marked as on the way"));
  const collect = useAction((note?: string) => pickupsApi.collect(p!.id, note), "Device collected");
  const deliveryStatus = useAction((v: { status: "OUT_FOR_DELIVERY" | "FAILED"; note?: string }) => deliveriesApi.setStatus(d!.id, v), (r) => (r.status === "FAILED" ? "Failed attempt saved" : "Marked as out for delivery"));
  const confirm = useAction((note?: string) => deliveriesApi.confirm(d!.id, note), "Delivery confirmed. This repair is complete.");

  if (p && p.staffId === me && b.status === "PICKUP_ASSIGNED") {
    return (
      <NextStep title="Collect the device">
        <p className="mb-4 flex items-start gap-2 text-[14px] text-muted">
          <MapPin className="mt-0.5 size-4 shrink-0 text-copper" /> {b.pickupAddress}
        </p>
        <div className="flex flex-wrap gap-2">
          {p.status !== "ON_THE_WAY" && (
            <Button variant="secondary" loading={pickupStatus.isPending} onClick={() => pickupStatus.mutate({ status: "ON_THE_WAY" })} icon={<Truck className="size-4" />}>
              I'm on the way
            </Button>
          )}
          <Button loading={collect.isPending} onClick={() => collect.mutate(undefined)} icon={<PackageCheck className="size-4" />}>
            Device collected
          </Button>
          <FailedAttempt label="Couldn't collect" pending={pickupStatus.isPending} onSubmit={(note) => pickupStatus.mutate({ status: "FAILED", note: note || undefined })} />
        </div>
      </NextStep>
    );
  }

  if (d && d.staffId === me && b.status === "DELIVERY_ASSIGNED") {
    const unpaid = b.invoice && b.invoice.paymentStatus === "UNPAID";
    return (
      <NextStep title={b.invoice ? "Deliver and collect payment" : "Return the device"}>
        <p className="mb-4 flex items-start gap-2 text-[14px] text-muted">
          <MapPin className="mt-0.5 size-4 shrink-0 text-copper" /> {b.pickupAddress}
        </p>
        {unpaid && (
          <div className="mb-4 rounded-xl bg-paper p-4">
            <PaymentRecorder invoiceId={b.invoice!.id} amount={b.invoice!.amount} />
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          {d.status !== "OUT_FOR_DELIVERY" && (
            <Button variant="secondary" loading={deliveryStatus.isPending} onClick={() => deliveryStatus.mutate({ status: "OUT_FOR_DELIVERY" })} icon={<Truck className="size-4" />}>
              Out for delivery
            </Button>
          )}
          <Button disabled={!!unpaid} loading={confirm.isPending} onClick={() => confirm.mutate(undefined)} icon={<Check className="size-4" />}>
            Confirm delivered
          </Button>
          <FailedAttempt label="Couldn't deliver" pending={deliveryStatus.isPending} onSubmit={(note) => deliveryStatus.mutate({ status: "FAILED", note: note || undefined })} />
        </div>
        {unpaid && <p className="mt-3 text-[13px] text-muted">Record the payment first. Delivery can't be confirmed while the invoice is unpaid.</p>}
      </NextStep>
    );
  }
  return null;
}

/* ───────────────────────── Customer ───────────────────────── */
export function EstimateDecision({ b }: { b: BookingDetail }) {
  const d = b.diagnosis!;
  const respond = useAction(
    (v: { decision: "APPROVE" | "REJECT"; note?: string }) => diagnosesApi.respond(d.id, v),
    (r) => (r.status === "APPROVED" ? "Estimate approved. The repair can start." : "Estimate rejected. We'll return your device."),
  );
  const [note, setNote] = useState("");
  const [rejectOpen, setRejectOpen] = useState(false);

  return (
    <div className="border-t border-line bg-warn-50/60 px-5 py-5">
      <p className="font-semicond text-[17px] font-bold">Do you approve this repair?</p>
      <p className="mt-1 text-[14px] text-muted">
        If you approve, the technician starts and you'll pay {money(d.estimatedCost)}. If you reject, the device comes back unrepaired with nothing to pay.
      </p>
      <Field label="Message to the technician" htmlFor="decision-note" className="mt-4">
        <Input id="decision-note" placeholder="Optional" value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="ok" size="lg" loading={respond.isPending && respond.variables?.decision === "APPROVE"} onClick={() => respond.mutate({ decision: "APPROVE", note: note.trim() || undefined })} icon={<Check className="size-4" />}>
          Approve {money(d.estimatedCost)}
        </Button>
        <Button variant="danger" size="lg" onClick={() => setRejectOpen(true)} icon={<X className="size-4" />}>
          Reject
        </Button>
      </div>
      <Modal open={rejectOpen} onClose={() => setRejectOpen(false)} title="Reject this estimate?" description="Your device will be returned without repair. You can't change this answer later.">
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setRejectOpen(false)}>Go back</Button>
          <Button
            variant="danger"
            loading={respond.isPending}
            onClick={() => respond.mutate({ decision: "REJECT", note: note.trim() || undefined }, { onSuccess: () => setRejectOpen(false) })}
          >
            Reject estimate
          </Button>
        </div>
      </Modal>
    </div>
  );
}

export function VideoConsultCard() {
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-line bg-card px-5 py-4">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-board text-copper">
        <Video className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-2 font-semibold">
          See the fault on a video call <Badge>Coming soon</Badge>
        </p>
        <p className="text-[13.5px] text-muted">Talk to the technician face to face before you decide. Video calls open here once they're connected.</p>
      </div>
      <Button variant="secondary" disabled>Start video call</Button>
    </div>
  );
}

export function ReviewForm({ bookingId }: { bookingId: string }) {
  const create = useAction(reviewsApi.create, "Thanks! Your review will appear after a quick check.");
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  return (
    <NextStep title="How did we do?">
      <div className="flex gap-1" role="radiogroup" aria-label="Rating" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={rating === n}
            aria-label={`${n} star${n > 1 ? "s" : ""}`}
            onMouseEnter={() => setHover(n)}
            onClick={() => setRating(n)}
            className="rounded-md p-0.5"
          >
            <motion.span className="block" animate={{ scale: (hover || rating) >= n ? 1.08 : 1 }} transition={{ type: "spring", duration: 0.25 }}>
              <Star className={clsx("size-8 transition-colors", (hover || rating) >= n ? "fill-copper text-copper" : "text-line")} />
            </motion.span>
          </button>
        ))}
      </div>
      <Textarea className="mt-4" rows={3} aria-label="Comment" placeholder="What went well, or what could be better? (optional)" value={comment} onChange={(e) => setComment(e.target.value)} />
      <Button className="mt-3" disabled={!rating} loading={create.isPending} onClick={() => create.mutate({ bookingId, rating, comment: comment.trim() || undefined })}>
        Submit review
      </Button>
    </NextStep>
  );
}
