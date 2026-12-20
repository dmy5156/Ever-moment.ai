import { Ceremony } from "./design";
const stamp = (d: Date) =>
  d
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.000Z$|\.\d{3}Z$/, "Z");
const escape = (s: string) =>
  s.replace(/[\\,;]/g, "\\$&").replace(/\r?\n/g, "\\n");
function fold(s: string) {
  let n = 0,
    out = "";
  for (const c of s) {
    const bytes = new TextEncoder().encode(c).length;
    if (n + bytes > 75) {
      out += "\r\n ";
      n = 1;
    }
    out += c;
    n += bytes;
  }
  return out;
}
export function calendar(id: string, names: string, e: Ceremony) {
  const start = new Date(e.start);
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//EverMoment//Invitation//EN",
    "BEGIN:VEVENT",
    "UID:" + id + "-" + e.slug + "@evermoment",
    "DTSTAMP:" + stamp(new Date()),
    "DTSTART:" + stamp(start),
    "DTEND:" + stamp(new Date(+start + 60000 * e.minutes)),
    "SUMMARY:" + escape(names + " · " + e.title),
    "LOCATION:" + escape(e.venue),
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ]
    .map(fold)
    .join("\r\n");
}
