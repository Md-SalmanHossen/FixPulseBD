import { clsx } from "clsx";
import { ImagePlus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { DeviceIcon } from "@/components/booking/bits";
import { Button, ErrorNote, Field, Input, PageHeader, Panel, Skeleton, Textarea } from "@/components/ui";
import { useAction, useCategories } from "@/hooks/queries";
import { ApiError, errorMessage } from "@/lib/api/client";
import { bookingsApi } from "@/lib/api/services";
import { useUser } from "@/lib/auth";
import { fmtDate, todayISO } from "@/lib/format";

export default function NewBooking() {
  const user = useUser();
  const navigate = useNavigate();
  const categories = useCategories();
  const [form, setForm] = useState({
    categoryId: "",
    brand: "",
    model: "",
    problemDescription: "",
    pickupAddress: user.address ?? "",
    preferredPickupDate: todayISO(),
  });
  const [photoUrl, setPhotoUrl] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");

  const create = useAction(bookingsApi.create, (b) => `Repair booked. Your tracking code is ${b.trackingCode}.`);
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const category = categories.data?.find((c) => c.id === form.categoryId);

  function addPhoto() {
    try {
      const u = new URL(photoUrl.trim());
      if (!/^https?:$/.test(u.protocol)) throw new Error();
      setPhotos((p) => [...p, u.toString()].slice(0, 5));
      setPhotoUrl("");
      setErrors((e) => ({ ...e, imageUrls: "" }));
    } catch {
      setErrors((e) => ({ ...e, imageUrls: "Paste a full image link starting with https://" }));
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const local: Record<string, string> = {};
    if (!form.categoryId) local.categoryId = "Choose what kind of device it is";
    if (!form.brand.trim()) local.brand = "Enter the brand";
    if (!form.model.trim()) local.model = "Enter the model";
    if (form.problemDescription.trim().length < 10) local.problemDescription = "Describe the problem in at least 10 characters";
    if (form.pickupAddress.trim().length < 5) local.pickupAddress = "Enter the address we should collect from";
    if (!form.preferredPickupDate || form.preferredPickupDate < todayISO()) local.preferredPickupDate = "Choose today or a later date";
    setErrors(local);
    if (Object.keys(local).length) return;

    setFormError("");
    try {
      const b = await create.mutateAsync({ ...form, imageUrls: photos.length ? photos : undefined });
      navigate(`/app/bookings/${b.id}`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 400) setErrors(err.fieldErrors());
      else setFormError(errorMessage(err));
    }
  }

  return (
    <>
      <PageHeader title="Book a repair" description="Tell us about the device. We'll collect it from your door, and you'll approve the price before any repair starts." />

      <form onSubmit={onSubmit} noValidate className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          {formError && <ErrorNote>{formError}</ErrorNote>}

          <Panel title="What needs fixing?">
            <fieldset>
              <legend className="mb-3 text-[13px] font-semibold">Device type</legend>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {categories.isLoading && Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-[74px] rounded-xl" />)}
                {categories.data?.map((c) => {
                  const on = c.id === form.categoryId;
                  return (
                    <label
                      key={c.id}
                      className={clsx(
                        "relative flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-copper",
                        on ? "border-board bg-board text-paper" : "border-line bg-card hover:border-ink/30",
                      )}
                    >
                      <input type="radio" name="category" value={c.id} checked={on} onChange={set("categoryId")} className="sr-only" />
                      <DeviceIcon category={c.name} className={clsx("size-6 shrink-0", on ? "text-copper" : "text-board")} />
                      <span className="min-w-0">
                        <span className="block text-[14px] font-semibold">{c.name}</span>
                        <span className={clsx("block truncate text-[12px]", on ? "text-paper/60" : "text-muted")}>{c.description}</span>
                      </span>
                    </label>
                  );
                })}
              </div>
              {errors.categoryId && <p className="mt-2 text-[13px] text-bad">{errors.categoryId}</p>}
            </fieldset>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Field label="Brand" htmlFor="brand" error={errors.brand}>
                <Input id="brand" placeholder="e.g. Samsung" value={form.brand} onChange={set("brand")} invalid={!!errors.brand} />
              </Field>
              <Field label="Model" htmlFor="model" error={errors.model}>
                <Input id="model" placeholder="e.g. Galaxy A54" value={form.model} onChange={set("model")} invalid={!!errors.model} />
              </Field>
            </div>
            <Field
              className="mt-4"
              label="What's wrong with it?"
              htmlFor="problem"
              error={errors.problemDescription}
              hint={`When it started and what happens. ${form.problemDescription.trim().length}/10 characters minimum.`}
            >
              <Textarea
                id="problem"
                rows={4}
                placeholder="e.g. The screen stays black after a fall, but I can hear notifications."
                value={form.problemDescription}
                onChange={set("problemDescription")}
                invalid={!!errors.problemDescription}
              />
            </Field>
          </Panel>

          <Panel title="Pickup">
            <div className="grid gap-4 sm:grid-cols-[1fr_200px]">
              <Field label="Pickup address" htmlFor="address" error={errors.pickupAddress}>
                <Input id="address" placeholder="House, road, area, city" value={form.pickupAddress} onChange={set("pickupAddress")} invalid={!!errors.pickupAddress} />
              </Field>
              <Field label="Preferred date" htmlFor="date" error={errors.preferredPickupDate}>
                <Input id="date" type="date" min={todayISO()} value={form.preferredPickupDate} onChange={set("preferredPickupDate")} invalid={!!errors.preferredPickupDate} />
              </Field>
            </div>
          </Panel>

          <Panel title="Photos" action={<span className="text-[13px] text-muted">Optional, up to 5</span>}>
            <p className="mb-3 text-[14px] text-muted">Photos of the damage help the technician prepare. Paste an image link for now; direct upload comes later.</p>
            <div className="flex gap-2">
              <Input
                aria-label="Image link"
                placeholder="https://…"
                value={photoUrl}
                disabled={photos.length >= 5}
                onChange={(e) => setPhotoUrl(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addPhoto();
                  }
                }}
                invalid={!!errors.imageUrls}
              />
              <Button type="button" variant="secondary" onClick={addPhoto} disabled={!photoUrl || photos.length >= 5} icon={<ImagePlus className="size-4" />}>
                Add
              </Button>
            </div>
            {errors.imageUrls && <p className="mt-2 text-[13px] text-bad">{errors.imageUrls}</p>}
            {photos.length > 0 && (
              <ul className="mt-4 grid grid-cols-3 gap-2.5 sm:grid-cols-5">
                {photos.map((p) => (
                  <li key={p} className="group relative aspect-square overflow-hidden rounded-xl border border-line bg-paper">
                    <img src={p} alt="" className="size-full object-cover" onError={(e) => (e.currentTarget.style.opacity = "0")} />
                    <button
                      type="button"
                      onClick={() => setPhotos((list) => list.filter((x) => x !== p))}
                      className="absolute top-1.5 right-1.5 grid size-7 place-items-center rounded-lg bg-card/90 text-bad opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100"
                      aria-label="Remove photo"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        {/* Live summary */}
        <aside className="lg:sticky lg:top-10 lg:self-start">
          <div className="overflow-hidden rounded-2xl bg-board text-paper">
            <div className="p-5">
              <p className="text-[13px] text-paper/60">Your repair ticket</p>
              <p className="mt-2 font-cond text-[28px] leading-none font-extrabold">
                {form.brand || form.model ? `${form.brand} ${form.model}`.trim() : <span className="text-paper/35">Brand and model</span>}
              </p>
              <p className="mt-2 flex items-center gap-2 text-[14px] text-paper/70">
                <DeviceIcon category={category?.name} className="size-4 text-copper" />
                {category?.name ?? "Device type"}
              </p>
              <dl className="mt-5 space-y-3 border-t border-paper/10 pt-4 text-[14px]">
                <div>
                  <dt className="text-[12.5px] text-paper/55">Pickup</dt>
                  <dd>{form.preferredPickupDate ? fmtDate(form.preferredPickupDate) : "—"}</dd>
                </div>
                <div>
                  <dt className="text-[12.5px] text-paper/55">From</dt>
                  <dd className="break-words">{form.pickupAddress || "—"}</dd>
                </div>
              </dl>
            </div>
            <div className="perforation h-3 bg-board" aria-hidden />
            <div className="p-5 text-[13.5px] text-paper/70">
              After booking, a staff member collects the device. A technician then sends you the cost and time, and nothing is repaired until you approve.
            </div>
          </div>
          <Button type="submit" size="lg" className="mt-4 w-full" variant="copper" loading={create.isPending}>
            Book this repair
          </Button>
        </aside>
      </form>
    </>
  );
}
