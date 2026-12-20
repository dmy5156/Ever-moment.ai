import { user } from "@/lib/session";
import { db, scope } from "@/lib/db";
import { design, registry, Style } from "@/packages/domain/design";
import Logout from "./logout";
export default async function Dashboard() {
  const me = await user();
  const projects = await db.project.findMany({
    where: scope(me.id),
    orderBy: { updatedAt: "desc" },
    include: { versions: { orderBy: { revision: "desc" }, take: 1 } },
  });
  return (
    <main className="wrap">
      <nav>
        <a className="brand" href="/">
          ✧ EverMoment
        </a>
        <Logout />
      </nav>
      <header>
        <small>PERSONAL WORKSPACE</small>
        <h1>My occasions</h1>
        <p>Start a new invitation</p>
        <div className="row">
          {Object.keys(registry).map((s) => (
            <a className="pill" key={s} href={"/studio/new?style=" + s}>
              + {registry[s as Style].type}
            </a>
          ))}
        </div>
      </header>
      {projects.map((p) => (
        <nav key={p.id}>
          <h3>{design.parse(p.versions[0].document).names}</h3>
          <span>{p.live ? "Published v" + p.live : "Private draft"}</span>
          <a className="pill" href={"/studio/" + p.id}>
            Edit ↗
          </a>
        </nav>
      ))}
    </main>
  );
}
