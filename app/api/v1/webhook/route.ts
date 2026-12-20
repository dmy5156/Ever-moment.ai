import { receive } from "@/lib/billing";
export async function POST(r: Request) {
  try {
    const raw = await r.text();
    const ok =
      raw.length < 64000 &&
      (await receive(
        raw,
        r.headers.get("x-razorpay-signature") || "",
        process.env.RAZORPAY_WEBHOOK_SECRET || "",
      ));
    return Response.json(ok, { status: ok ? 200 : 400 });
  } catch {
    return Response.json(false, { status: 400 });
  }
}
