import { readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
writeFileSync(
  ".env",
  readFileSync(".env.example", "utf8")
    .replace("CHANGE_SECRET", randomBytes(32).toString("hex"))
    .replace("CHANGE_RENDER_KEY", randomBytes(32).toString("hex"))
    .replace("CHANGE_PASSWORD", randomBytes(24).toString("hex")),
  { flag: "wx", mode: 0o600 },
);
