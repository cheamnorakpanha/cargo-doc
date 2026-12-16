"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  ArrowDownLeft,
  ArrowRight,
  WifiOff,
  ShieldCheck,
  HardDrive,
  type LucideIcon,
} from "lucide-react";
import { ModuleType, isFullyChecked } from "@/features/parser/fields";
import { ExtractedRecord } from "@/features/parser/types";
import { cn } from "@/utils/cn";

interface Summary {
  total: number;
  issues: number;
  checked: number;
}

/** Reads a module's saved records just to count them (no re-validation). */
function readSummary(moduleType: ModuleType): Summary {
  try {
    const raw = localStorage.getItem(`cargodoc_records_${moduleType}`);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return { total: 0, issues: 0, checked: 0 };
    const records = parsed as ExtractedRecord[];
    const vinCounts = new Map<string, number>();
    for (const r of records) {
      const vin = String(r.vin ?? "").trim().toUpperCase();
      if (vin) vinCounts.set(vin, (vinCounts.get(vin) ?? 0) + 1);
    }
    const issues = records.filter((r) => {
      const vin = String(r.vin ?? "").trim().toUpperCase();
      const nonDuplicate = (r.validationErrors ?? []).filter((e) => e !== "Duplicate VIN");
      return nonDuplicate.length > 0 || (vin && (vinCounts.get(vin) ?? 0) > 1);
    }).length;
    const checked = records.filter((r) => isFullyChecked(r, moduleType)).length;
    return { total: records.length, issues, checked };
  } catch {
    return { total: 0, issues: 0, checked: 0 };
  }
}

const MODULES: {
  type: ModuleType;
  href: string;
  title: string;
  icon: LucideIcon;
  description: string;
  fields: string[];
}[] = [
  {
    type: "export",
    href: "/export",
    title: "Export",
    icon: ArrowUpRight,
    description: "Bills of lading and export declarations.",
    fields: ["Date", "Invoice No", "Barge", "VIN"],
  },
  {
    type: "import",
    href: "/import",
    title: "Import",
    icon: ArrowDownLeft,
    description: "Import taxation and customs declarations.",
    fields: ["Date", "Invoice No", "Barge", "VIN", "Power", "Year", "Amount"],
  },
];

export default function Home() {
  const [summaries, setSummaries] = useState<Record<ModuleType, Summary> | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSummaries({ export: readSummary("export"), import: readSummary("import") });
  }, []);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-6 md:px-8 md:py-10">
      <header className="space-y-2">
        <p className="text-xs font-medium uppercase tracking-wider text-primary">
          CargoDoc
        </p>
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
          Turn shipping PDFs into checked records
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground md:text-base">
          Drop import or export documents, review every extracted VIN, invoice and
          barge number side by side, then export a clean spreadsheet. No typing,
          no uploads.
        </p>
      </header>

      <section className="grid gap-4 md:grid-cols-2" aria-label="Modules">
        {MODULES.map((m) => {
          const s = summaries?.[m.type];
          const pct = s && s.total ? Math.round((s.checked / s.total) * 100) : 0;
          return (
            <Link
              key={m.type}
              href={m.href}
              className="group surface flex flex-col p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <m.icon size={20} />
                  </span>
                  <div>
                    <h2 className="text-base font-semibold">{m.title}</h2>
                    <p className="text-xs text-muted-foreground">{m.description}</p>
                  </div>
                </div>
                <ArrowRight
                  size={18}
                  className="mt-1 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                />
              </div>

              <div className="mt-5 grid grid-cols-3 divide-x divide-border rounded-lg border border-border bg-muted/40">
                <Metric label="Records" value={s?.total} />
                <Metric
                  label="Need review"
                  value={s?.issues}
                  className={s && s.issues > 0 ? "text-destructive" : undefined}
                />
                <Metric label="Checked" value={s ? `${pct}%` : undefined} />
              </div>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {m.fields.map((f) => (
                  <span
                    key={f}
                    className="rounded-md border border-border px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground"
                  >
                    {f}
                  </span>
                ))}
              </div>
            </Link>
          );
        })}
      </section>

      <section
        aria-label="Privacy"
        className="grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-3"
      >
        {[
          {
            icon: ShieldCheck,
            title: "Never uploaded",
            text: "PDFs are read and OCR'd inside your browser. Nothing is sent to a server.",
          },
          {
            icon: HardDrive,
            title: "Saved in this browser",
            text: "Records persist in local storage so a refresh keeps your work. Clear all removes them.",
          },
          {
            icon: WifiOff,
            title: "Works offline",
            text: "The app, the PDF engine and the OCR model are cached after the first visit.",
          },
        ].map((item) => (
          <div key={item.title} className="flex gap-3 bg-card p-4">
            <item.icon size={18} className="mt-0.5 shrink-0 text-success" />
            <div>
              <p className="text-sm font-semibold">{item.title}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{item.text}</p>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}

function Metric({
  label,
  value,
  className,
}: {
  label: string;
  value: number | string | undefined;
  className?: string;
}) {
  return (
    <div className="px-3 py-2.5">
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p className={cn("font-mono tabular text-lg font-semibold", className)}>
        {value ?? <span className="inline-block h-5 w-8 animate-pulse rounded bg-muted" />}
      </p>
    </div>
  );
}
