import type { Metadata } from "next";
import { ProjectsPanel } from "@/components/super/panels";

export const metadata: Metadata = { title: "Proyectos · Supercomputer" };

export default function SuperProjectsPage() {
  return <ProjectsPanel />;
}
