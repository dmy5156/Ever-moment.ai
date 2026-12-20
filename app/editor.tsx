"use client";
import Download from "./download";
import { Access } from "./access";
import Assistant from "./assistant";
import { Guests } from "./guests";
import { useEffect, useState } from "react";
import {
  Design,
  design,
  ceremony,
  registry,
  Style,
  Ceremony,
  blocks,
  valentineWeek,
} from "@/packages/domain/design";
import Invitation from "./invitation";
import dynamic from "next/dynamic";
const Card = dynamic(() => import("./card"), { ssr: false });
import QR from "qrcode";
type Project = {
  restricted?: boolean;
  id: string;
  revision: number;
  slug: string;
  live: number | null;
  document: Design;
};
export default function Editor({ project }: { project: Project }) {
  const [narrow, preview] = useState(false);
  const [card, toggle] = useState(false);
  const [ready, hydrate] = useState(false);

  useEffect(() => hydrate(true), []);
  const [d, set] = useState(() => structuredClone(project.document)),
    [index, select] = useState(0),
    [revision, rev] = useState(project.revision),
    [dirty, mark] = useState(false),
    [status, say] = useState(""),
    [busy, wait] = useState(false),
    [live, publish] = useState(project.live),
    [qr, show] = useState("");
  const e = d.events[index],
    p = e.page,
    valid = design.safeParse(d).success;
  useEffect(() => {
    if (!dirty || !project.id || busy) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = true;
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, busy, project.id]);
  const update = (fn: () => void) => {
    if (busy) return;
    fn();
    set(structuredClone(d));
    mark(true);
    say("Edited");
  };
  const path = "/api/v1/projects" + (project.id ? "/" + project.id : ""),
    url = "/i/" + project.slug;
  useEffect(() => {
    if (live) QR.toDataURL(location.origin + url).then(show);
  }, [live, url]);
  async function act(action: string, target?: number) {
    if (busy) return;
    wait(true);
    try {
      const res = await fetch(path, {
        method: project.id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          project.id
            ? {
                action,
                revision,
                target,
                document: action === "save" ? d : undefined,
              }
            : d,
        ),
      });
      if (!res.ok) {
        say(
          res.status === 409
            ? "Revision conflict. Copy your changes before reloading."
            : "Could not save. Check the fields and your session.",
        );
        return;
      }
      if (!project.id) {
        location.replace("/studio/" + (await res.json()).id);
        return;
      }
      if (action === "remove") {
        location.assign("/dashboard");
        return;
      }
      if (action === "save") {
        rev(revision + 1);
        mark(false);
        say("Draft saved");
      } else {
        publish(action === "publish" ? target || revision : null);
        say(action === "publish" ? "Published" : "Link revoked");
      }
    } catch {
      say("Connection lost. Check the current version before retrying.");
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    if (!project.id || !dirty || !valid || busy || status !== "Edited") return;
    const timer = setTimeout(() => act("save"), 1400);
    return () => clearTimeout(timer);
  }, [d, busy, status]);
  const field = (
    name: string,
    value: string,
    fn: (s: string) => void,
    type = "text",
  ) => (
    <label>
      {name}
      <input
        type={type}
        value={value}
        onChange={(a) => update(() => fn(a.target.value))}
      />
    </label>
  );
  return (
    <main className="studio">
      <aside>
        <a href="/dashboard">← My occasions</a>
        <h3>{project.id ? "Edit invitation" : "New occasion"}</h3>
        <fieldset disabled={busy || !ready}>
          {field("Display names", d.names, (s) => (d.names = s))}
          <label>
            Occasion
            <select
              value={d.occasion}
              onChange={(a) =>
                update(
                  () => (d.occasion = a.target.value as Design["occasion"]),
                )
              }
            >
              {[
                "Wedding",
                "Birthday",
                "Anniversary",
                "Romance",
                "Engagement",
                "Baby shower",
                "Graduation",
                "Housewarming",
              ].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label>
            Date language
            <select
              value={d.locale}
              onChange={() =>
                update(
                  () => (d.locale = d.locale === "en-IN" ? "hi-IN" : "en-IN"),
                )
              }
            >
              <option value="en-IN">English</option>
              <option value="hi-IN">हिन्दी</option>
            </select>
          </label>
          <div className="row">
            {d.events.map((a, i) => (
              <button
                key={a.slug}
                className={index === i ? "" : "link"}
                onClick={() => select(i)}
              >
                {a.slug}
              </button>
            ))}
          </div>
          <label>
            Add ceremony
            <select
              value=""
              onChange={(a) => {
                const slug = a.target.value as Ceremony["slug"];
                if (slug)
                  update(() => {
                    select(d.events.length);
                    d.events.push(
                      ceremony(
                        p.style,
                        slug,
                        slug[0].toUpperCase() + slug.slice(1),
                      ),
                    );
                  });
              }}
            >
              <option value="">Choose a page…</option>
              {["haldi", "sangeet", "mehendi", "reception", "party", "dinner"]
                .filter((t) => !d.events.some((a) => a.slug === t))
                .map((t) => (
                  <option key={t}>{t}</option>
                ))}
            </select>
          </label>
          {field("Event title", e.title, (s) => (e.title = s))}
          {field(
            "Start · India time",
            e.start
              ? new Date(Date.parse(e.start) + 19800000)
                  .toISOString()
                  .slice(0, 16)
              : "",
            (s) =>
              (e.start = s
                ? new Date(s + ":00+05:30").toISOString().replace(".000Z", "Z")
                : ""),
            "datetime-local",
          )}
          {field(
            "Reveal from · India time (optional)",
            p.release
              ? new Date(Date.parse(p.release) + 19800000)
                  .toISOString()
                  .slice(0, 16)
              : "",
            (s) => {
              if (s) p.release = new Date(s + ":00+05:30").toISOString();
              else delete p.release;
            },
            "datetime-local",
          )}
          {d.occasion === "Romance" && d.events.length === 1 && e.start && (
            <button
              onClick={() => update(() => d.events.push(...valentineWeek(e)))}
            >
              Add eight daily Valentine cards from this date
            </button>
          )}
          {field(
            "Duration in minutes",
            String(e.minutes),
            (s) => (e.minutes = Number(s)),
            "number",
          )}
          {field("Venue", e.venue, (s) => (e.venue = s))}
          <label>
            Design
            <select
              value={p.style}
              onChange={(a) =>
                update(() => (p.style = a.target.value as Style))
              }
            >
              {Object.entries(registry).map(([k, t]) => (
                <option key={k} value={k}>
                  {t.title}
                </option>
              ))}
            </select>
          </label>
          <label>
            Message
            <textarea
              value={p.story}
              maxLength={1500}
              onChange={(a) => update(() => (p.story = a.target.value))}
            />
          </label>
          {project.id && (
            <label>
              Photo for published page and card
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={async (a) => {
                  const file = a.target.files?.[0];
                  if (!file) return;
                  wait(true);
                  try {
                    const res = await fetch(
                      "/api/v1/media?project=" + project.id,
                      { method: "POST", body: file },
                    );
                    if (!res.ok) throw Error();
                    const { id } = await res.json();
                    update(() => (e.page.photo = id));
                  } catch {
                    say(
                      "Photo unavailable. Use JPEG, WebP or PNG under 5 MB and 16 MP.",
                    );
                  } finally {
                    wait(false);
                  }
                }}
              />
            </label>
          )}
          {p.photo && (
            <button onClick={() => update(() => delete p.photo)}>
              Remove photo
            </button>
          )}
          <details>
            <summary>Arrange sections</summary>
            {p.sections.map((s, i) => (
              <div className="row" key={s}>
                {s}
                <button
                  disabled={!i}
                  onClick={() =>
                    update(() => {
                      p.sections.splice(i, 1);
                      p.sections.splice(i - 1, 0, s);
                    })
                  }
                >
                  ↑
                </button>
                {s !== "Hero" && (
                  <button onClick={() => update(() => p.sections.splice(i, 1))}>
                    Hide
                  </button>
                )}
              </div>
            ))}
            {blocks
              .filter((s) => !p.sections.includes(s))
              .map((s) => (
                <button
                  key={s}
                  onClick={() => update(() => p.sections.push(s))}
                >
                  + {s}
                </button>
              ))}
          </details>
          {index > 0 && (
            <button
              className="link"
              onClick={() =>
                update(() => {
                  d.events.splice(index, 1);
                  select(0);
                })
              }
            >
              Remove page
            </button>
          )}
          <p role="status">
            {valid ? status : "Complete names, venue and date on every page."}
          </p>
          <div className="row">
            <button disabled={!valid || !dirty} onClick={() => act("save")}>
              {project.id ? "Save" : "Create draft"}
            </button>
            {project.id && !dirty && (
              <>
                <a target="_blank" href={"/preview/" + project.id}>
                  Preview ↗
                </a>
                <button
                  onClick={() => {
                    if (
                      confirm(
                        project.restricted
                          ? "Publish for private sharing and revoke older guest links?"
                          : "Anyone with this link can view all released event facts and page photos. Publish?",
                      )
                    )
                      act("publish");
                  }}
                >
                  Publish v{revision}
                </button>
              </>
            )}
          </div>
          {project.id && !dirty && (
            <Access
              key={live}
              id={project.id}
              restricted={!!project.restricted}
              live={live}
            />
          )}
          {live && (
            <>
              {!project.restricted && (
                <>
                  <a href={url} target="_blank">
                    View live v{live} ↗
                  </a>
                  <button
                    className="link"
                    onClick={() =>
                      navigator.clipboard.writeText(location.origin + url)
                    }
                  >
                    Copy link
                  </button>
                  {qr && <img src={qr} alt="Invitation QR code" />}
                </>
              )}
              <button onClick={() => act("unpublish")}>Unpublish</button>
            </>
          )}
          {project.id && (
            <details>
              <summary>Manage project</summary>
              {revision > 1 && (
                <button
                  onClick={() => {
                    const n = Number(
                      prompt("Publish saved version 1–" + revision),
                    );
                    if (n > 0 && n <= revision) act("publish", n);
                  }}
                >
                  Publish earlier version
                </button>
              )}
              <button
                className="link"
                onClick={() => {
                  if (confirm("Delete project and revoke public access?"))
                    act("remove");
                }}
              >
                Delete project
              </button>
            </details>
          )}
          {project.id && !dirty && (
            <Assistant
              key={e.slug + revision}
              projectId={project.id}
              base={revision}
              event={e}
              apply={(changes) => update(() => Object.assign(p, changes))}
            />
          )}
          {project.id && <Guests id={project.id} />}
        </fieldset>
      </aside>
      <div className={narrow ? "stage narrow" : "stage"}>
        <div className="row">
          {!card && (
            <button onClick={() => preview(!narrow)}>
              {narrow ? "Full width" : "Phone preview"}
            </button>
          )}
          <button onClick={() => toggle(!card)}>
            {card ? "Edit website" : "Edit card"}
          </button>
        </div>
        {card && !dirty && project.id && (
          <Download
            projectId={project.id}
            revision={revision}
            ceremony={e.slug}
          />
        )}
        {card ? (
          <Card
            key={e.slug}
            e={e}
            names={d.names}
            locale={d.locale}
            disabled={busy}
            save={(layers) => update(() => (e.card.layers = layers))}
          />
        ) : (
          <Invitation
            key={e.slug}
            d={d}
            index={index}
            open
            navigate={select}
            base={"/preview/" + project.id}
          />
        )}
      </div>
    </main>
  );
}
