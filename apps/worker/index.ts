import { Queue, Worker } from "bullmq";
import { db } from "../../lib/db";
import { settle } from "../../lib/proposals";
const url = new URL(process.env.REDIS_URL!);
const connection = {
  host: url.hostname,
  port: Number(url.port || 6379),
  username: url.username || undefined,
  password: decodeURIComponent(url.password) || undefined,
  tls: url.protocol === "rediss:" ? {} : undefined,
};
const queue = new Queue("plans", { connection });
const worker = new Worker(
  "plans",
  async (job) => {
    await settle(job.data.id);
  },
  { connection, concurrency: 2 },
);
worker.on("failed", async (job) => {
  if (job && job.attemptsMade >= 3) await settle(job.data.id, true);
});
worker.on("error", () => console.error("Worker connection interrupted"));
// Pending database rows double as an outbox. Re-scan after Redis loss.
async function dispatch() {
  try {
    for (const { id } of await db.proposal.findMany({
      where: { status: "queued" },
      take: 100,
      orderBy: { createdAt: "asc" },
      select: { id: true },
    })) {
      await queue.add(
        "plan",
        { id },
        {
          jobId: id,
          attempts: 3,
          backoff: { type: "exponential", delay: 1000 },
          removeOnComplete: true,
          removeOnFail: true,
        },
      );
    }
  } catch {
    console.error("Retrying proposal dispatch");
  } finally {
    setTimeout(dispatch, 1000);
  }
}
void dispatch();
import { render } from "./export";
const renders = new Queue("exports", { connection });
const exporter = new Worker("exports", async (job) => render(job.data.id), {
  connection,
  concurrency: 1,
});
exporter.on("error", () => console.error("Export queue interrupted"));
exporter.on("failed", async (job, error) => {
  console.error(error.name);
  if (job && job.attemptsMade >= 3)
    await db.renderJob.updateMany({
      where: { id: job.data.id, status: "queued" },
      data: { status: "failed" },
    });
});
async function scan() {
  try {
    for (const { id } of await db.renderJob.findMany({
      where: { status: "queued" },
      select: { id: true },
      take: 20,
      orderBy: { createdAt: "asc" },
    }))
      await renders.add(
        "render",
        { id },
        {
          jobId: id,
          attempts: 3,
          backoff: { type: "exponential", delay: 1500 },
          removeOnComplete: true,
          removeOnFail: true,
        },
      );
  } catch {
    console.error("Retrying export dispatch");
  } finally {
    setTimeout(scan, 2000);
  }
}
void scan();
