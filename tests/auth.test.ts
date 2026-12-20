import test from "node:test";
import assert from "node:assert/strict";
import { auth } from "../lib/auth";
import { db, scope } from "../lib/db";
export async function signup() {
  const result = await auth.api.signUpEmail({
    body: {
      email: crypto.randomUUID() + "@example.com",
      password: crypto.randomUUID(),
      name: "Test",
    },
  });
  return result.user.id;
}
test("personal workspace isolation", async () => {
  const a = await signup(),
    b = await signup();
  const space = await db.workspace.findUniqueOrThrow({ where: { ownerId: a } });
  const { id } = await db.project.create({ data: { workspaceId: space.id } });
  assert.equal(await db.project.count({ where: { id, ...scope(a) } }), 1);
  assert.equal(await db.project.count({ where: { id, ...scope(b) } }), 0);
  await db.project.delete({ where: { id } });
});
import { design, demo } from "../packages/domain/design";
import { create, read, change, published } from "../lib/projects";
test("strict schema and publication lifecycle", async () => {
  const d = demo("lotus");
  assert(!design.safeParse({ ...d, html: "<script>" }).success);
  assert(
    !design.safeParse({ ...d, events: [...d.events, d.events[1]] }).success,
  );
  const a = await signup(),
    b = await signup();
  const { id, slug } = await create(a, d);
  assert(!(await read(b, id)));
  assert(!(await change(b, id, 1, "publish")));
  assert(!(await published(slug)));
  assert(await change(a, id, 1, "publish"));
  const results = await Promise.all(
    [1, 2].map(() => change(a, id, 1, "save", { ...d, names: "New" })),
  );
  assert.equal(results.filter(Boolean).length, 1);
  assert(!(await change(a, id, 1, "publish")));
  await assert.rejects(change(a, id, 2, "publish", undefined, 99));
  assert.equal((await published(slug))?.names, d.names);
  assert.equal((await read(a, id))?.document.names, "New");
  assert(await change(a, id, 2, "remove"));
  assert(!(await published(slug)));
});
import { calendar } from "../packages/domain/calendar";
test("folds Unicode and escapes ICS delimiters", () => {
  const ics = calendar("one", "प्रिय".repeat(50), {
    ...demo("lotus").events[0],
    venue: "A,B;C",
  });
  assert(ics.includes("LOCATION:A\\,B\\;C"));
  assert(ics.split("\r\n").every((line) => Buffer.byteLength(line) <= 75));
  assert(ics.includes("DTEND:20280214T153000Z"));
});
import { receive, product } from "../lib/billing";
import { createHmac } from "node:crypto";
import { POST } from "../app/api/v1/rsvp/route";
test("verified purchase, replay, amount and refund order", async () => {
  const secret = crypto.randomUUID(),
    provider = crypto.randomUUID(),
    payment = crypto.randomUUID();
  const row = await db.purchase.create({
    data: {
      projectId: crypto.randomUUID(),
      provider,
      amount: product.amount,
      product: product.code,
    },
  });
  async function send(status: string, amount = 4900, key = secret) {
    const raw = JSON.stringify({
      event: "payment." + status,
      payload: {
        payment: {
          entity: {
            id: payment,
            order_id: provider,
            status,
            amount,
            currency: "INR",
          },
        },
      },
    });
    return receive(
      raw,
      createHmac("sha256", key).update(raw).digest("hex"),
      secret,
    );
  }
  assert(!(await send("captured", 1)));
  assert(!(await send("captured", 4900, "wrong")));
  assert(await send("captured"));
  assert(await send("captured"));
  assert.equal(await db.receipt.count({ where: { orderId: row.id } }), 1);
  assert(await send("refunded"));
  assert(await send("captured"));
  assert.equal(
    (await db.purchase.findUniqueOrThrow({ where: { provider } })).state,
    "refunded",
  );
});
test("only live ceremonies receive bounded replies", async () => {
  const u = await signup(),
    { slug, id } = await create(u, demo("lotus"));
  const reply = (count: number) =>
    POST(
      new Request("http://localhost", {
        method: "POST",
        headers: { origin: process.env.BETTER_AUTH_URL! },
        body: JSON.stringify({ slug, count, name: "Ravi", ceremony: "haldi" }),
      }),
    );
  assert(!(await reply(1)).ok);
  await change(u, id, 1, "publish");
  assert(!(await reply(11)).ok);
  assert((await reply(2)).ok);
  await change(u, id, 1, "unpublish");
  assert(!(await reply(1)).ok);
});
import { media, upload } from "../lib/media";
import sharp from "sharp";
test("private normalized photo follows active publication", async () => {
  const a = await signup(),
    b = await signup(),
    d = demo("rose"),
    p = await create(a, d);
  const image = await sharp({
    create: { width: 4, height: 4, channels: 3, background: "white" },
  })
    .png()
    .toBuffer();
  await assert.rejects(upload(b, p.id, image));
  await assert.rejects(upload(a, p.id, Buffer.from("bad")));
  const { id } = await upload(a, p.id, image);
  assert(!(await media(id, b, p.slug)));
  d.events[0].page.photo = id;
  await change(a, p.id, 1, "save", d);
  await change(a, p.id, 2, "publish");
  assert.equal(
    (await sharp(await media(id, b, p.slug)).metadata()).format,
    "webp",
  );
  await change(a, p.id, 2, "unpublish");
  assert(!(await media(id, b, p.slug)));
});
import { proposal, reserve, settle } from "../lib/proposals";
import { patch } from "../packages/domain/plan";
test("review-only plans, limited credits and idempotent settlement", async () => {
  const a = await signup(),
    b = await signup(),
    p = await create(a, demo("rose"));
  const job = {
    projectId: p.id,
    id: crypto.randomUUID(),
    base: 1,
    ceremony: "invite",
    tone: "Regal",
  };
  assert(!(await reserve(b, job)));
  assert(await reserve(a, job));
  assert(await reserve(a, job));
  await Promise.all([settle(job.id), settle(job.id)]);
  assert(!(await proposal(b, job.id)));
  const result = (await proposal(a, job.id))?.result;
  assert(result?.requiresReview);
  assert(!patch.safeParse({ ...result, script: "alert(1)" }).success);
  assert.equal((await read(a, p.id))?.document.events[0].page.style, "rose");
  const wallet = await db.wallet.findUniqueOrThrow({
    where: { workspaceId: p.workspaceId },
  });
  assert.equal(wallet.available, 9);
});
import { guestView, valentineWeek } from "../packages/domain/design";
test("server gates all eight daily pages and strips private layers", () => {
  const d = demo("rose");
  d.events.push(...valentineWeek(d.events[0]));
  const start = Date.parse(d.events[0].start);
  assert.equal(guestView(d, start - 1)?.events.length, 1);
  assert.equal(guestView(d, start)?.events.length, 2);
  const all = guestView(d, start + 8 * 86400000)!;
  assert.equal(all.events.length, 9);
  assert(all.events.every((e) => !e.card.layers.length));
  d.events[0].page.release = d.events[0].start;
  assert(!guestView(d, start - 1));
});
import { access } from "../lib/access";
test("private grants rotate links and cannot survive republication", async () => {
  const owner = await signup(),
    p = await create(owner, demo("rose"));
  await change(owner, p.id, 1, "publish");
  assert(!(await access("stranger", p.id, "private")));
  await access(owner, p.id, "private");
  const { slug } = await db.project.findUniqueOrThrow({ where: { id: p.id } });
  assert(!(await published(p.slug)));
  assert(!(await published(slug)));
  const grant = await access(owner, p.id, "issue");
  assert(grant?.token);
  assert(await published(slug, grant.token));
  await change(owner, p.id, 1, "publish");
  assert(!(await published(slug, grant.token)));
});
