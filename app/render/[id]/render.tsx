"use client";
import dynamic from "next/dynamic";
import { Ceremony } from "@/packages/domain/design";
const Card = dynamic(() => import("@/app/card"), { ssr: false });
export default function Render(props: {
  names: string;
  locale: string;
  e: Ceremony;
  photo?: string;
}) {
  return <Card {...props} printing disabled save={() => {}} />;
}
