import { Art, palette } from "./art";
import { registry, Style, demo } from "@/packages/domain/design";
function Brand() {
  return (
    <a href="/" className="brand">
      ✧ EverMoment
    </a>
  );
}
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ occasion?: string }>;
}) {
  const filter = (await searchParams).occasion;
  return (
    <main className="wrap">
      <nav>
        <Brand />
        <a href="/dashboard">My studio ↗</a>
      </nav>
      <header>
        <small>THE DIGITAL INVITATION ATELIER</small>
        <h1>
          Make it <i>unforgettable.</i>
        </h1>
        <p>
          Design a personal invitation, from the first reveal to the last dance.
        </p>
      </header>
      <div className="row filters">
        {["All", "Wedding", "Birthday", "Anniversary"].map((t) => (
          <a
            key={t}
            aria-current={(filter || "All") === t ? "page" : undefined}
            href={t === "All" ? "/" : "/?occasion=" + t}
          >
            {t}
          </a>
        ))}
      </div>
      <div className="collection">
        {(Object.keys(registry) as Style[])
          .filter((s) => !filter || registry[s].type === filter)
          .map((s) => (
            <article key={s}>
              <a className="cover" style={palette(s)} href={"/demo/" + s}>
                <Art style={s} />
                <div>
                  <small>{registry[s].type}</small>
                  <h2>{demo(s).names}</h2>
                  <span>View invitation ↗</span>
                </div>
              </a>
              <nav>
                <h3>{registry[s].title}</h3>
                <a className="pill" href={"/studio/new?style=" + s}>
                  Use design
                </a>
              </nav>
            </article>
          ))}
      </div>
    </main>
  );
}
