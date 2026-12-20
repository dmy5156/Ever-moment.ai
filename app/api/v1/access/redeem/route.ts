import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { allowed } from "@/lib/access";
import { createHash } from "node:crypto";
import { z } from "zod";
export async function POST(r: Request) {
  const deny = () => Response.json(null, { status: 404 });
  if (r.headers.get("origin") !== process.env.BETTER_AUTH_URL) return deny();
  const data = z
    .strictObject({ token: z.string().length(43) })
    .safeParse(await r.json().catch(() => null));
  if (!data.success) return deny();
  const { token } = data.data;
  const grant = await db.grant.findUnique({
    where: { digest: createHash("sha256").update(token).digest("hex") },
  });
  const p =
    grant &&
    (await db.project.findFirst({
      where: { id: grant.projectId, deleted: false, restricted: true },
    }));
  if (!p || !(await allowed(p, token))) return deny();
  const res = NextResponse.json({ slug: p.slug });
  res.cookies.set("invite-" + p.slug, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    expires: grant!.expiresAt,
    path: "/",
  });
  return res;
}
