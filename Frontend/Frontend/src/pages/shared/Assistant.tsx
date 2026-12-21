import { BookOpenText, Send } from "lucide-react";
import { Badge, Button, PageHeader } from "@/components/ui";

const EXAMPLES = [
  "My laptop fan is loud and it shuts down during games",
  "Phone charges only when the cable is held at an angle",
  "TV has sound but the screen goes dark after a few minutes",
];

export default function Assistant() {
  return (
    <>
      <PageHeader
        title="Repair assistant"
        description="Describe a fault in plain words and get likely causes and checks, taken from real hardware repair guides."
        actions={<Badge tone="moving">Coming soon</Badge>}
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="flex min-h-[420px] flex-col rounded-2xl border border-line bg-card">
          <div className="flex flex-1 flex-col items-center justify-center px-6 py-10 text-center">
            <p className="font-cond text-[30px] leading-tight font-extrabold">What's wrong with the device?</p>
            <p className="mt-2 max-w-[44ch] text-[14.5px] text-muted">
              Every answer will quote the guide it came from, so you can check it yourself. This feature is being connected to the backend.
            </p>
            <ul className="mt-6 flex max-w-xl flex-wrap justify-center gap-2">
              {EXAMPLES.map((e) => (
                <li key={e} className="rounded-full border border-line px-3.5 py-1.5 text-[13.5px] text-muted">
                  {e}
                </li>
              ))}
            </ul>
          </div>
          <div className="flex gap-2 border-t border-line p-3">
            <input disabled className="h-11 flex-1 rounded-[10px] border border-line bg-paper px-3 text-[15px] placeholder:text-faint" placeholder="Describe the problem…" aria-label="Describe the problem" />
            <Button size="lg" disabled icon={<Send className="size-4" />}>
              Ask
            </Button>
          </div>
        </section>
        <aside className="rounded-2xl bg-board p-6 text-paper">
          <BookOpenText className="size-6 text-copper" />
          <p className="mt-3 font-semicond text-lg font-bold">How the answers are made</p>
          <ol className="mt-4 space-y-3 text-[14px] text-paper/75">
            <li><span className="font-semibold text-paper">1. Search the guides.</span> Your question is matched against troubleshooting guides stored in the database.</li>
            <li><span className="font-semibold text-paper">2. Pick the best passages.</span> The closest matching sections are selected.</li>
            <li><span className="font-semibold text-paper">3. Write the answer.</span> Gemini answers using only those passages and links each one.</li>
          </ol>
        </aside>
      </div>
    </>
  );
}
