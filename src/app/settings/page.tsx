"use client";

import React, { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { Sun, Moon, Monitor, CheckCircle2 } from "lucide-react";
import { cn } from "@/utils/cn";
import packageJson from "../../../package.json";

const THEMES = [
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
  { id: "system", label: "System", icon: Monitor },
] as const;

export default function Settings() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 md:px-8 md:py-10">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Preferences are saved in this browser only.
        </p>
      </header>

      <Section title="Appearance" description="Choose how CargoDoc looks on this device.">
        <div className="grid max-w-md grid-cols-3 gap-2">
          {THEMES.map((opt) => {
            const selected = mounted && theme === opt.id;
            return (
              <button
                key={opt.id}
                onClick={() => setTheme(opt.id)}
                aria-pressed={selected}
                className={cn(
                  "flex flex-col items-center gap-2 rounded-lg border p-3 text-xs font-medium transition-colors",
                  selected
                    ? "border-primary bg-primary/5 text-primary ring-1 ring-primary/30"
                    : "border-border text-muted-foreground hover:border-foreground/25 hover:text-foreground",
                )}
              >
                <opt.icon size={18} />
                {opt.label}
              </button>
            );
          })}
        </div>
      </Section>

      <Section
        title="OCR engine"
        description="Used automatically when a PDF has no text layer (scanned documents)."
      >
        <p className="text-sm leading-relaxed text-muted-foreground">
          CargoDoc uses <strong className="text-foreground">Tesseract.js</strong>{" "}
          (WebAssembly, LSTM English model) to read scanned pages inside your
          browser. The engine and its language data are served by CargoDoc
          itself and cached for offline use. No API key is needed and page
          images never leave your device.
        </p>
      </Section>

      <Section title="About">
        <dl className="grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-border bg-border text-sm sm:grid-cols-2">
          <Item label="Version" value={<span className="font-mono">{packageJson.version}</span>} />
          <Item label="PDF engine" value="pdf.js (local)" />
          <Item label="OCR provider" value="Tesseract.js (local, offline)" />
          <Item
            label="Privacy"
            value={
              <span className="inline-flex items-center gap-1 font-medium text-success">
                <CheckCircle2 size={14} /> Local only
              </span>
            }
          />
        </dl>
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          A static web app that runs entirely in the browser sandbox and makes
          no requests to external servers or CDNs.
        </p>
      </Section>
    </div>
  );
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="surface p-5 shadow-sm">
      <h2 className="text-sm font-semibold">{title}</h2>
      {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Item({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="bg-card px-4 py-3">
      <dt className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-0.5">{value}</dd>
    </div>
  );
}
