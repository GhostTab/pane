import type { Metadata } from "next";
import { Studio } from "@/components/studio";
import { examples } from "@/lib/examples";

export const metadata: Metadata = { title: "Try Studio" };

export default function StudioDemo() {
  return <Studio initial={{ ...examples[0], theme: "cosmic" }} demo/>;
}
