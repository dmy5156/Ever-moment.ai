import { db } from "../lib/db";
import { authorized, ticket } from "../lib/exports";
import assert from "node:assert/strict";
import { create } from "../lib/projects";
import { demo } from "../packages/domain/design";
import { enqueue } from "../lib/exports";
import { auth } from "../lib/auth";
async function main() {
  const { user } = await auth.api.signUpEmail({
    body: {
      email: crypto.randomUUID() + "@example.com",
      password: crypto.randomUUID(),
      name: "Test",
    },
  });
  const p = await create(user.id, demo("lunar"));
  for (const format of ["png", "pdf"]) {
    const input = { format, revision: 1, projectId: p.id, ceremony: "invite" };
    assert(!(await enqueue("someone", input)));
    const job = await enqueue(user.id, input);
    assert(job);
    assert(!authorized(job.id, ticket("other")));
    console.log("queued", job.id);
    for (let i = 0; i < 90; i++) {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      const result = await db.renderJob.findUniqueOrThrow({
        where: { id: job.id },
      });
      assert.notEqual(result.status, "failed");
      if (result.output) {
        const bytes = Buffer.from(result.output);
        if (format === "pdf")
          assert.equal(bytes.subarray(0, 4).toString(), "%PDF");
        else {
          assert.equal(bytes.readUInt32BE(16), 1080);
          assert.equal(bytes.readUInt32BE(20), 1620);
        }
        console.log(format, bytes.length);
        break;
      }
      assert(i < 89);
    }
  }
}
void main();
