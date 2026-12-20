import { z } from "zod";
export const registry = {
  lotus: {
    title: "Lotus Mahal",
    type: "Wedding",
    ink: "#653422",
    paper: "#fff1d8",
    accent: "#b47c36",
    flower: 8,
  },
  lunar: {
    title: "Midnight Wish",
    type: "Birthday",
    ink: "#fff4d9",
    paper: "#12294a",
    accent: "#efc980",
    flower: 5,
  },
  rose: {
    title: "Rose Letters",
    type: "Anniversary",
    ink: "#ffebdf",
    paper: "#612439",
    accent: "#ffb69c",
    flower: 12,
  },
} as const;
export type Style = keyof typeof registry;
const line = z
  .string()
  .trim()
  .min(1)
  .max(100)
  .regex(/^[^<>\x00-\x1f]+$/);
export const week = [
  "rose-day",
  "propose-day",
  "chocolate-day",
  "teddy-day",
  "promise-day",
  "hug-day",
  "kiss-day",
  "valentines-day",
] as const;
export const event = z.strictObject({
  slug: z.enum([
    "invite",
    "haldi",
    "sangeet",
    "reception",
    "mehendi",
    "party",
    "dinner",
    ...week,
  ]),
  title: line,
  venue: line,
  start: z.iso.datetime({ precision: 0 }),
  minutes: z.number().int().min(1).max(1440),
  zone: z.literal("Asia/Kolkata"),
});
export const blocks = [
  "Opening",
  "Hero",
  "Story",
  "Countdown",
  "Venue",
  "Schedule",
  "RSVP",
] as const;
export const page = z.strictObject({
  kind: z.literal("WEBSITE"),
  photo: z.uuid().optional(),
  release: z.iso.datetime().optional(),
  style: z.enum(["lotus", "lunar", "rose"]),
  story: z
    .string()
    .max(1500)
    .regex(/^[^<>]*$/),
  sections: z
    .array(z.enum(blocks))
    .max(7)
    .refine((s) => s.includes("Hero") && new Set(s).size === s.length),
});
export const layer = z.strictObject({
  id: z.uuid(),
  type: z.enum(["text", "circle", "box", "photo"]),
  text: z.string().max(200),
  bind: z.enum(["names", "date", "venue", "title", "none"]),
  x: z.number().min(0).max(1080),
  y: z.number().min(0).max(1620),
  size: z.number().min(12).max(500),
  rotation: z.number().min(-360).max(360),
  color: z.string().regex(/^#[a-f0-9]{6}$/i),
});
export const design = z
  .strictObject({
    schemaVersion: z.literal(1),
    names: line,
    occasion: z.enum([
      "Wedding",
      "Birthday",
      "Anniversary",
      "Romance",
      "Engagement",
      "Baby shower",
      "Graduation",
      "Housewarming",
    ]),
    locale: z.enum(["en-IN", "hi-IN"]),
    events: z
      .array(
        event.extend({
          page,
          card: z.strictObject({
            kind: z.literal("CANVAS"),
            layers: z
              .array(layer)
              .max(40)
              .refine((l) => new Set(l.map((a) => a.id)).size === l.length),
          }),
        }),
      )
      .min(1)
      .max(15),
  })
  .refine(
    (d) =>
      d.events[0].slug === "invite" &&
      new Set(d.events.map((e) => e.slug)).size === d.events.length,
  );
export type Design = z.infer<typeof design>;
export type Ceremony = Design["events"][number];
export function date(e: Ceremony, locale: string) {
  return (
    new Date(e.start).toLocaleString(locale, {
      dateStyle: "long",
      timeStyle: "short",
      timeZone: e.zone,
    }) + " IST"
  );
}
export function ceremony(
  style: Style,
  slug: Ceremony["slug"],
  title: string,
): Ceremony {
  return {
    slug,
    title,
    zone: "Asia/Kolkata",
    venue: "",
    start: "",
    minutes: 120,
    page: { kind: "WEBSITE", style, story: "", sections: [...blocks] },
    card: {
      kind: "CANVAS",
      layers: (["title", "names", "date", "venue"] as const).map((bind, i) => ({
        id: crypto.randomUUID(),
        type: "text",
        bind,
        text: "",
        x: 90,
        y: [390, 610, 950, 1080][i],
        rotation: 0,
        size: [54, 100, 42, 38][i],
        color: registry[style].ink,
      })),
    },
  };
}
export function demo(style: Style): Design {
  const occasion = registry[style].type;
  return {
    names: { lotus: "Anaya & Dev", lunar: "Mira", rose: "Ira & Arjun" }[style],
    occasion,
    locale: "en-IN",
    schemaVersion: 1,
    events: (
      (style === "lotus"
        ? ["invite", "haldi", "sangeet"]
        : ["invite"]) as Ceremony["slug"][]
    ).map((slug, i) => {
      const e = ceremony(
        style,
        slug,
        i ? ["", "Haldi", "Sangeet"][i] : occasion,
      );
      e.start = [
        "2028-02-14T13:30:00Z",
        "2028-02-13T04:00:00Z",
        "2028-02-13T13:00:00Z",
      ][i];
      e.venue = [
        "The Jasmine Pavilion, Jaipur",
        "Marigold Courtyard, Jaipur",
        "Moonlit Terrace, Jaipur",
      ][i];
      e.page.story = {
        lotus:
          "Two families, one beautiful beginning. Join us beneath the jasmine as we make our promises.",
        lunar:
          "Make a wish under a sky full of stars. Come for the cake and stay for the dancing.",
        rose: "From our first cup of coffee to a thousand shared mornings, every year brings us closer.",
      }[style];
      return e;
    }),
  };
}

export function visible(e: Ceremony, now = Date.now()) {
  return !e.page.release || Date.parse(e.page.release) <= now;
}
export function guestView(input: unknown, now = Date.now()) {
  const d = design.parse(input);
  if (!visible(d.events[0], now)) return;
  d.events = d.events.filter((e) => visible(e, now));
  for (const e of d.events) {
    e.card.layers = [];
    if (!e.page.sections.includes("Story")) e.page.story = "";
  }
  return d;
}
export function valentineWeek(main: Ceremony) {
  if (!main.start) throw Error("Choose the start date");
  return week.map((slug, i) => {
    const style = (["rose", "lotus", "lunar"] as const)[i % 3];
    const day = ceremony(
      style,
      slug,
      slug
        .split("-")
        .map((t) => t[0].toUpperCase() + t.slice(1))
        .join(" "),
    );
    day.start = new Date(Date.parse(main.start) + i * 86400000)
      .toISOString()
      .replace(".000Z", "Z");
    day.page.release = day.start;
    day.page.sections = ["Opening", "Hero", "Story", "Schedule"];
    day.venue = main.venue;
    day.card.layers.push({
      id: crypto.randomUUID(),
      type: i % 2 ? "circle" : "box",
      text: "",
      bind: "none",
      x: 540,
      y: 310,
      size: 30 + i * 4,
      rotation: 45,
      color: registry[style].accent,
    });
    return day;
  });
}
