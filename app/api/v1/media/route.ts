import { cookies } from "next/headers";
import { media, upload } from "@/lib/media";
import { auth } from "@/lib/auth";
import { z } from "zod";
export async function POST(r: Request) {
  const session = await auth.api.getSession({ headers: r.headers });
  if (!session || r.headers.get("origin") !== process.env.BETTER_AUTH_URL)
    return Response.json(null, { status: 403 });
  try {
    const id = z.uuid().parse(new URL(r.url).searchParams.get("project"));
    if (
      !Number(r.headers.get("content-length")) ||
      Number(r.headers.get("content-length")) > 5000000
    )
      throw Error();
    return Response.json(
      await upload(session.user.id, id, Buffer.from(await r.arrayBuffer())),
    );
  } catch {
    return Response.json(null, { status: 400 });
  }
}
export async function GET(r: Request) {
  const q = new URL(r.url).searchParams;
  const user = (await auth.api.getSession({ headers: r.headers }))?.user.id;
  const bytes = await media(
    q.get("id") || "",
    user,
    q.get("slug") || "",
    (await cookies()).get("invite-" + q.get("slug"))?.value,
  );
  return bytes
    ? new Response(new Uint8Array(bytes), {
        headers: {
          "Content-Type": "image/webp",
          "Cache-Control": "private, no-store",
        },
      })
    : new Response(null, { status: 404 });
}
