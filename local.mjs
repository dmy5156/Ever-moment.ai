import Postgres from "embedded-postgres";
const url = new URL(process.env.DATABASE_URL);
if (url.hostname !== "127.0.0.1") throw Error("Local only");
const db = new Postgres({
  databaseDir: ".pg",
  user: url.username,
  password: url.password,
  port: Number(url.port),
  persistent: true,
});
if (!process.getBuiltinModule("fs").existsSync(".pg/PG_VERSION")) {
  await db.initialise();
  await db.start();
  await db.createDatabase("ever");
} else await db.start();
