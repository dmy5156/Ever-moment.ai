import { allowed } from "./access";
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
} from "@aws-sdk/client-s3";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import sharp from "sharp";
import { db, scope } from "./db";
import { guestView } from "@/packages/domain/design";
const Bucket = process.env.R2_PRIVATE_BUCKET;
const client = Bucket
  ? new S3Client({
      region: "auto",
      endpoint: process.env.R2_ENDPOINT,
      credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID!,
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
      },
    })
  : null;
export async function upload(userId: string, projectId: string, bytes: Buffer) {
  if (
    bytes.length > 5000000 ||
    !(await db.project.findFirst({
      where: { id: projectId, ...scope(userId) },
    })) ||
    (await db.asset.count({ where: { projectId } })) >= 25
  )
    throw Error("Upload refused");
  const image = sharp(bytes, { limitInputPixels: 16000000 });
  const meta = await image.metadata();
  if (
    !["jpeg", "png", "webp"].includes(meta.format) ||
    (meta.pages && meta.pages > 1)
  )
    throw Error("Invalid photo");
  const Body = await image
    .rotate()
    .resize({
      width: 1800,
      height: 1800,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 84 })
    .toBuffer();
  const key = crypto.randomUUID() + ".webp";
  if (client)
    await client.send(
      new PutObjectCommand({
        Bucket,
        Key: key,
        Body,
        ContentType: "image/webp",
      }),
    );
  else if (process.env.NODE_ENV !== "production") {
    await mkdir(".media", { recursive: true });
    await writeFile(".media/" + key, Body, { flag: "wx" });
  } else throw Error("Configure private storage");
  return db.asset.create({ data: { key, projectId }, select: { id: true } });
}
export async function media(
  id: string,
  userId?: string,
  slug?: string,
  token?: string,
) {
  const asset = await db.asset.findUnique({ where: { id } });
  if (!asset) return;
  const p = await db.project.findFirst({
    where: { id: asset.projectId, deleted: false },
  });
  if (!p) return;
  if (
    !userId ||
    !(await db.project.findFirst({ where: { id: p.id, ...scope(userId) } }))
  ) {
    if (!p.live || p.slug !== slug || !(await allowed(p, token))) return;
    const v = await db.version.findUniqueOrThrow({
      where: { projectId_revision: { projectId: p.id, revision: p.live } },
    });
    if (!guestView(v.document)?.events.some((e) => e.page.photo === id)) return;
  }
  if (client)
    return (
      await client.send(new GetObjectCommand({ Bucket, Key: asset.key }))
    ).Body?.transformToByteArray();
  if (process.env.NODE_ENV !== "production")
    return readFile(".media/" + asset.key);
}
