"use client";
import { useState } from "react";
import { patch, tone } from "@/packages/domain/plan";
import { Ceremony } from "@/packages/domain/design";
export default function Assistant({
  projectId,
  base,
  event,
  apply,
}: {
  projectId: string;
  base: number;
  event: Ceremony;
  apply: (changes: Pick<Ceremony["page"], "story" | "style">) => void;
}) {
  const [status, set] = useState(""),
    [plan, review] = useState<ReturnType<typeof patch.parse>>();
  return (
    <details>
      <summary>Design assistant · mock</summary>
      <p>One test credit per suggestion. Includes 10 per workspace.</p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const id = crypto.randomUUID(),
            url = "/api/v1/proposals";
          const input = {
            projectId,
            base,
            id,
            ceremony: event.slug,
            tone: new FormData(e.currentTarget).get("tone"),
          };
          set("Working…");
          review(undefined);
          try {
            if (
              !(
                await fetch(url, {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify(input),
                })
              ).ok
            )
              throw Error();
            for (let n = 0; n < 20; n++) {
              await new Promise((r) => setTimeout(r, 1000));
              const job = await (await fetch(url + "?id=" + id)).json();
              if (job.status === "failed") throw Error();
              if (
                job.status === "ready" &&
                job.base === base &&
                job.ceremony === event.slug
              ) {
                review(patch.parse(job.result));
                set("Review before applying");
                return;
              }
            }
            set("Still queued. Check the worker.");
          } catch {
            set("Check your credits and saved version.");
          }
        }}
      >
        <label>
          Tone
          <select name="tone">
            {tone.options.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <button disabled={status === "Working…"}>Suggest design</button>
      </form>
      <p role="status">{status}</p>
      {plan && (
        <div>
          <p>
            {event.page.style} → {plan.style}
          </p>
          <p>{plan.story}</p>
          <button
            onClick={() => apply({ style: plan.style, story: plan.story })}
          >
            Apply to draft
          </button>
          <button className="link" onClick={() => review(undefined)}>
            Discard
          </button>
        </div>
      )}
    </details>
  );
}
