import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { user } from "@/lib/session";
import { read, published } from "@/lib/projects";
import { demo, registry, Style } from "@/packages/domain/design";
import Invitation from "./invitation";
export type Props = {
  params: Promise<{ id: string; child?: string[] }>;
  searchParams: Promise<{ style?: string }>;
};
export async function view(mode: "demo" | "preview" | "i", props: Props) {
  const { id, child = [] } = await props.params;
  const d =
    mode === "i"
      ? await published(id, (await cookies()).get("invite-" + id)?.value)
      : mode === "preview"
        ? (await read((await user()).id, id))?.document
        : Object.hasOwn(registry, id)
          ? demo(id as Style)
          : null;
  if (!d || child.length > 1) notFound();
  const index = d.events.findIndex((e) => e.slug === (child[0] || "invite"));
  if (index < 0) notFound();
  return (
    <>
      {mode !== "i" && (
        <nav className="bar">
          <a href={mode === "demo" ? "/" : "/studio/" + id}>
            ← {mode === "demo" ? "Collection" : "Studio"}
          </a>
          {mode === "demo" ? (
            <a href={"/studio/new?style=" + id}>Use design ↗</a>
          ) : (
            "Private preview"
          )}
        </nav>
      )}
      <Invitation index={index} d={d} base={"/" + mode + "/" + id} />
    </>
  );
}
