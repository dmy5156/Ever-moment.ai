import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const p = await browser.newPage();
  p.on("pageerror", (e) => console.error(e.message));
  p.on("dialog", (d) => d.accept());
  const click = (t) => p.getByText(t, { exact: true }).first().click();
  const fill = (t, v) => p.getByLabel(t).first().fill(v);
  await p.goto("http://localhost:3000/login");
  await click("Create an account");
  await fill("Name", "Test");
  await fill("Email", crypto.randomUUID() + "@example.com");
  await fill("Password", crypto.randomUUID());
  await click("Sign up");
  await p.waitForURL("**/dashboard");
  await click("+ Wedding");
  await p.waitForLoadState("networkidle");
  await fill("Display names", "Riya & Sam");
  for (const slug of ["invite", "haldi", "sangeet"]) {
    if (slug !== "invite")
      await p.getByLabel("Add ceremony").selectOption(slug);
    await fill("Start", "2029-02-20T14:30");
    await fill("Venue", "Example Garden");
  }
  await click("Create draft");
  await click("Publish v1");
  const url = await p.getByText("View live v1").getAttribute("href");
  const guest = await browser.newPage();
  await guest.goto("http://localhost:3000" + url);
  await guest.getByText("Open invitation").click();
  await guest.getByText("Haldi ↗").click();
  await guest.getByText("Open invitation").click();
  assert(
    (await guest.getByText("Add to calendar").getAttribute("href")).includes(
      "090000Z",
    ),
  );
  await guest.getByLabel("Your name").fill("Mira");
  await guest.getByText("Send RSVP").click();
  await guest.getByText("Thank you for responding.").waitFor();
  await click("Design assistant · mock");
  await click("Suggest design");
  await click("Apply to draft");
  await p.getByText("Draft saved").waitFor();
  assert(!(await guest.content()).includes("With full hearts"));
  await click("Edit card");
  await click("+ circle");
  await click("Undo");
  await click("Redo");
  for (const format of ["PNG", "PDF"]) {
    const download = p.waitForEvent("download");
    await click("Export " + format);
    const bytes = await (
      await import("node:fs/promises")
    ).readFile(await (await download).path());
    if (format === "PNG") {
      assert.equal(bytes.readUInt32BE(16), 1080);
      assert.equal(bytes.readUInt32BE(20), 1620);
    } else assert.equal(bytes.subarray(0, 4).toString(), "%PDF");
  }
  await p.getByText("Access · Unlisted").waitFor();
  await click("Access · Unlisted");
  await click("Require a private link");
  await p.locator("fieldset:not([disabled])").first().waitFor();
  await click("Access · Private");
  await click("Create 7-day guest link");
  const link = await p.getByLabel("Guest link").inputValue();
  await guest.goto(link);
  await guest.getByText("View invitation").click();
  await guest.getByText("Open invitation").click();
  await guest.getByText("Directions ↗").waitFor();
  if (!(await p.getByText("Revoke all links").isVisible()))
    await click("Access · Private");
  await Promise.all([
    p.waitForResponse((r) => r.url().endsWith("/api/v1/access")),
    click("Revoke all links"),
  ]);
  await p.getByText("Access · Private").waitFor();
  await guest.reload();
  await guest.getByText("404", { exact: true }).first().waitFor();
  console.log("Guest journey passed");
} finally {
  await browser.close();
}
