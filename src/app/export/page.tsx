"use client";

import { ArrowUpRight } from "lucide-react";
import { ModuleWorkspace } from "@/components/ModuleWorkspace";

export default function ExportModule() {
  return (
    <ModuleWorkspace
      moduleType="export"
      title="Export"
      description="Extract and verify shipping data from export logistics documents."
      icon={ArrowUpRight}
    />
  );
}
