import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { db, scope } from "./db";
export const product = {
  code: "guest-export-v1",
  amount: 4900,
  currency: "INR",
} as const;
export async function order(userId: string, projectId: string) {
  const key = process.env.RAZORPAY_KEY_ID,
    secret = process.env.RAZORPAY_KEY_SECRET;
  if (
    !key?.startsWith("rzp_test_") ||
    !secret ||
    !process.env.RAZORPAY_WEBHOOK_SECRET
  )
    return null;
  if (
    !(await db.project.findFirst({
      where: { id: projectId, ...scope(userId) },
    }))
  )
    return null;
  const row = await db.purchase.upsert({
    where: { projectId },
    create: { projectId, amount: product.amount, product: product.code },
    update: {},
  });
  if (row.state !== "pending") return null;
  if (row.provider) return { key, id: row.provider };
  if (
    !(
      await db.purchase.updateMany({
        where: { id: row.id, state: "pending", provider: null },
        data: { state: "creating" },
      })
    ).count
  )
    return null;
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization:
        "Basic " + Buffer.from(key + ":" + secret).toString("base64"),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: row.amount,
      currency: "INR",
      receipt: row.id,
    }),
  });
  if (!res.ok) return null;
  const { id } = z
    .object({
      id: z.string().startsWith("order_"),
      amount: z.literal(row.amount),
      currency: z.literal("INR"),
    })
    .parse(await res.json());
  await db.purchase.update({
    where: { id: row.id },
    data: { provider: id, state: "pending" },
  });
  return { key, id };
}
const payment = z.object({
  id: z.string().min(1),
  order_id: z.string(),
  amount: z.number().int(),
  currency: z.literal("INR"),
  status: z.string(),
});
export async function receive(raw: string, signature: string, secret: string) {
  if (
    !secret ||
    !/^[a-f0-9]{64}$/.test(signature) ||
    !timingSafeEqual(
      Buffer.from(signature, "hex"),
      createHmac("sha256", secret).update(raw).digest(),
    )
  )
    return false;
  const { event, payload } = z
    .object({
      event: z.enum(["payment.captured", "payment.refunded"]),
      payload: z.object({ payment: z.object({ entity: payment }) }),
    })
    .parse(JSON.parse(raw));
  const p = payload.payment.entity,
    refund = event === "payment.refunded";
  if (p.status !== (refund ? "refunded" : "captured")) return false;
  return db.$transaction(async (tx) => {
    const row = await tx.purchase.findUnique({
      where: { provider: p.order_id },
    });
    if (
      !row ||
      row.amount !== p.amount ||
      (row.payment && row.payment !== p.id)
    )
      return false;
    const id = event + "-" + p.id;
    if (
      !(
        await tx.receipt.createMany({
          data: [{ id, kind: event, orderId: row.id }],
          skipDuplicates: true,
        })
      ).count
    )
      return true;
    await tx.purchase.updateMany({
      where: {
        id: row.id,
        state: { not: "refunded" },
        OR: [{ payment: null }, { payment: p.id }],
      },
      data: { payment: p.id, state: refund ? "refunded" : "paid" },
    });
    return true;
  });
}
