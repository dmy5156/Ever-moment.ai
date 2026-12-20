"use client";
import { RSVP } from "./guests";
import { useState, useEffect } from "react";
import { Design, date } from "@/packages/domain/design";
import { calendar } from "@/packages/domain/calendar";
import { Art, palette } from "./art";
function Clock({ start }: { start: string }) {
  const [now, set] = useState(0);
  useEffect(() => {
    set(Date.now());
    const id = setInterval(() => set(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const t = Math.floor((Date.parse(start) - now) / 1000);
  return now && t > 0 ? (
    <div className="row">
      {[
        Math.floor(t / 86400),
        Math.floor(t / 3600) % 24,
        Math.floor(t / 60) % 60,
        t % 60,
      ].map((v, i) => (
        <div key={i}>
          <h2>{v}</h2>
          <small>{["Days", "Hours", "Min", "Sec"][i]}</small>
        </div>
      ))}
    </div>
  ) : null;
}
export default function Invitation({
  d,
  index = 0,
  base,
  open = false,
  navigate,
}: {
  navigate?: (i: number) => void;
  d: Design;
  index?: number;
  base: string;
  open?: boolean;
}) {
  const [ready, hydrate] = useState(false);
  useEffect(() => hydrate(true), []);
  const e = d.events[index],
    p = e.page;
  const [sealed, set] = useState(!open && p.sections.includes("Opening"));
  const href = (s: string) => base + (s === "invite" ? "" : "/" + s);
  return (
    <div className="invite" style={palette(p.style)} lang={d.locale}>
      {sealed ? (
        <div className="opening">
          <button
            disabled={!ready}
            className="envelope"
            onClick={() => set(false)}
          >
            <b>✧</b>
            <span>Open invitation</span>
          </button>
          <h2>{d.names}</h2>
          <small>{e.title}</small>
        </div>
      ) : (
        <div className="reveal">
          {p.sections.map((s) => {
            switch (s) {
              case "Hero":
                return (
                  <section key={s} style={{ padding: 0 }}>
                    <div className="cover">
                      <Art style={p.style} />
                      <div>
                        <small>{e.title}</small>
                        <h2>{d.names}</h2>
                        <p>{e.start && date(e, d.locale)}</p>
                      </div>
                    </div>
                    {p.photo && (
                      <details>
                        <summary>Reveal photograph</summary>
                        <img
                          alt={e.title}
                          loading="lazy"
                          src={
                            "/api/v1/media?id=" +
                            p.photo +
                            "&slug=" +
                            base.split("/").pop()
                          }
                        />
                      </details>
                    )}
                  </section>
                );
              case "Story":
                return (
                  p.story && (
                    <section key={s}>
                      <small>✧</small>
                      <h3>{p.story}</h3>
                    </section>
                  )
                );
              case "Countdown":
                return <Clock key={s} start={e.start} />;
              case "Venue":
                return (
                  <section key={s}>
                    <small>Join us at</small>
                    <h3>{e.venue}</h3>
                    <div className="row">
                      <a
                        className="pill"
                        target="_blank"
                        rel="noreferrer"
                        href={
                          "https://www.google.com/maps/search/?api=1&query=" +
                          encodeURIComponent(e.venue)
                        }
                      >
                        Directions ↗
                      </a>
                      {ready && e.start && (
                        <a
                          className="pill"
                          download={e.slug + ".ics"}
                          href={
                            "data:text/calendar;charset=utf-8," +
                            encodeURIComponent(
                              calendar(base.split("/").pop()!, d.names, e),
                            )
                          }
                        >
                          Add to calendar
                        </a>
                      )}
                    </div>
                  </section>
                );
              case "Schedule":
                return (
                  d.events.length > 1 && (
                    <section key={s}>
                      <small>Other celebrations</small>
                      {d.events.map(
                        (a, i) =>
                          i !== index && (
                            <a
                              className="event"
                              onClick={(ev) => {
                                if (navigate) {
                                  ev.preventDefault();
                                  navigate(i);
                                }
                              }}
                              key={a.slug}
                              href={href(a.slug)}
                            >
                              <h3>{a.title} ↗</h3>
                              {a.start && date(a, d.locale)}
                            </a>
                          ),
                      )}
                    </section>
                  )
                );
              case "RSVP":
                return base.startsWith("/i/") ? (
                  <RSVP key={s} slug={base.slice(3)} ceremony={e.slug} />
                ) : null;
              default:
                return null;
            }
          })}
          <footer>✧ EverMoment</footer>
        </div>
      )}
    </div>
  );
}
