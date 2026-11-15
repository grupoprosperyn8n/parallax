import type { Metadata } from "next";
import { MemoryPanel } from "@/components/super/panels";

export const metadata: Metadata = { title: "Memoria · Supercomputer" };

export default function SuperMemoryPage() {
  return <MemoryPanel />;
}
