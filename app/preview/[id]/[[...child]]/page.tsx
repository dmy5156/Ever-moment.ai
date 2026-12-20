import { view, Props } from "@/app/routeView";
export const dynamic = "force-dynamic";
export default function Page(props: Props) {
  return view("preview", props);
}
