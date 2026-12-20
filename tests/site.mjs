import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const p = await browser.newPage({ reducedMotion: "reduce" });
  p.on("pageerror", (err) => console.error(err.message));
  for (const width of [320, 390, 768, 1440]) {
    await p.setViewportSize({ width, height: 850 });
    for (const path of ["/", "/demo/lotus", "/demo/lunar", "/demo/rose"]) {
      await p.goto("http://localhost:3000" + path);
      if (path != "/") {
        await p.getByText("Open invitation").click();
        await p.getByText("Directions").waitFor();
      }
      await p.evaluate(() => document.fonts.ready);
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        path + width,
      );
      if (width === 1440 && path === "/")
        await p.screenshot({ path: "../landing.png" });
    }
    console.log(width, "ok");
  }
} finally {
  await browser.close();
}
