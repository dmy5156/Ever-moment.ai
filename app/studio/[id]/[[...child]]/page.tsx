import { user } from "@/lib/session";
import { read } from "@/lib/projects";
import { Props } from "@/app/routeView";
import { Style, registry, ceremony, Design } from "@/packages/domain/design";
import { notFound } from "next/navigation";
import Editor from "@/app/editor";
export default async function Studio(props: Props) {
  const me = await user(),
    { id } = await props.params;
  const style = (await props.searchParams).style || "lotus";
  if (!Object.hasOwn(registry, style)) notFound();
  const s = style as Style,
    occasion = registry[s].type;
  const blank: Design = {
    schemaVersion: 1,
    names: "",
    occasion,
    locale: "en-IN",
    events: [ceremony(s, "invite", occasion)],
  };
  const project =
    id === "new"
      ? { id: "", revision: 0, slug: "", live: null, document: blank }
      : await read(me.id, id);
  if (!project) notFound();
  return <Editor project={project} />;
}
