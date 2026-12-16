"use client";

import { ArrowDownLeft } from "lucide-react";
import { ModuleWorkspace } from "@/components/ModuleWorkspace";

export default function ImportModule() {
  return (
    <ModuleWorkspace
      moduleType="import"
      title="Import"
      description="Extract and verify shipping data from import taxation and customs declarations."
      icon={ArrowDownLeft}
    />
  );
}
