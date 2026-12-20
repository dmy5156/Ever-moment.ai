import { chromium } from "playwright";
import { jsPDF } from "jspdf";
import sharp from "sharp";
import { db } from "../../lib/db";
import { ticket } from "../../lib/exports";
export async function render(id: string) {
  const job = await db.renderJob.findFirst({ where: { id, status: "queued" } });
  if (!job) return;
  const origin = new URL(process.env.BETTER_AUTH_URL!).origin;
  const target = origin + "/render/" + id;
  const browser = await chromium.launch({
    executablePath: process.env.CHROME,
    chromiumSandbox: process.env.NODE_ENV === "production",
  });
  try {
    const p = await browser.newPage({
      serviceWorkers: "block",
      reducedMotion: "reduce",
      viewport: { width: 1280, height: 2200 },
    });
    await p.route("**/*", (route) => {
      const u = new URL(route.request().url());
      if (u.href === target)
        return route.continue({
          headers: {
            ...route.request().headers(),
            "x-render-ticket": ticket(id),
          },
        });
      if (u.origin === origin && u.pathname.startsWith("/_next/static/"))
        return route.continue();
      return route.abort();
    });
    await p.routeWebSocket("**/*", (socket) => {
      const u = new URL(socket.url());
      if (
        process.env.NODE_ENV !== "production" &&
        u.host === new URL(origin).host &&
        u.pathname.startsWith("/_next/")
      )
        socket.connectToServer();
      else socket.close();
    });
    await p.goto(target, { waitUntil: "domcontentloaded" });
    await p.waitForSelector("body[data-printable=yes]", { timeout: 25000 });
    const data = await p
      .locator("canvas")
      .first()
      .evaluate((canvas) => (canvas as HTMLCanvasElement).toDataURL());
    const png = Buffer.from(data.split(",")[1], "base64");
    const { width, height } = await sharp(png).metadata();
    if (width !== 1080 || height !== 1620 || png.length > 10000000)
      throw Error("Export dimensions");
    let output = new Uint8Array(png);
    if (job.format === "pdf") {
      const pdf = new jsPDF({ unit: "pt", format: [360, 540], compress: true });
      pdf.addImage(data, "PNG", 0, 0, 360, 540);
      output = new Uint8Array(pdf.output("arraybuffer"));
    }
    await db.renderJob.updateMany({
      where: { id, status: "queued" },
      data: { output, status: "ready" },
    });
  } finally {
    await browser.close();
  }
}
