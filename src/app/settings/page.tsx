"use client";

import React, { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import {
  Settings as SettingsIcon,
  Sun,
  Moon,
  Monitor,
  Cpu,
  Info,
  CheckCircle,
} from "lucide-react";

import packageJson from "../../../package.json";

export default function Settings() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // Set mounted state to prevent hydration mismatches
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="max-w-3xl mx-auto py-8 animate-pulse space-y-6">
        <div className="h-8 w-48 bg-muted rounded"></div>
        <div className="h-40 bg-muted rounded-xl"></div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto py-8 space-y-8 animate-fade-in">
      {/* Title */}
      <div className="flex items-center gap-2 text-foreground">
        <SettingsIcon className="text-primary" size={24} />
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
      </div>

      {/* Theme Section */}
      <section className="glass-panel rounded-2xl p-6 shadow-sm space-y-4">
        <h2 className="text-base font-bold flex items-center gap-2">
          Appearance
        </h2>
        <p className="text-xs text-muted-foreground">
          Select how you want CargoDoc to look on your screen. This preference
          will be saved locally.
        </p>

        <div className="grid grid-cols-3 gap-3 max-w-md pt-2">
          {[
            { id: "light", label: "Light", icon: Sun },
            { id: "dark", label: "Dark", icon: Moon },
            { id: "system", label: "System", icon: Monitor },
          ].map((opt) => {
            const Icon = opt.icon;
            const isSelected = theme === opt.id;
            return (
              <button
                key={opt.id}
                onClick={() => setTheme(opt.id)}
                className={`flex flex-col items-center justify-center gap-2 p-3.5 border rounded-xl font-medium text-xs transition-all cursor-pointer ${
                  isSelected
                    ? "bg-primary border-primary text-primary-foreground shadow-sm scale-[1.02]"
                    : "bg-card/50 hover:bg-secondary/40 border-border text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon size={18} />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Local OCR Engine Info Section */}
      <section className="glass-panel rounded-2xl p-6 shadow-sm space-y-3">
        <h2 className="text-base font-bold flex items-center gap-2">
          <Cpu size={18} className="text-primary" /> OCR Engine
        </h2>
        <p className="text-xs text-muted-foreground leading-relaxed">
          CargoDoc uses <strong>Tesseract.js</strong> (WebAssembly, LSTM English
          model) to extract text from scanned PDFs directly inside your browser.
          The OCR engine, its WebAssembly core and the English language data are
          served from CargoDoc itself and cached for offline use, so OCR works
          without an internet connection. No API key is required, and document
          images never leave your device.
        </p>
      </section>

      {/* About Section */}
      <section className="glass-panel rounded-2xl p-6 shadow-sm space-y-4">
        <h2 className="text-base font-bold flex items-center gap-2">
          <Info size={18} className="text-primary" /> About CargoDoc
        </h2>
        <p className="text-xs text-muted-foreground leading-relaxed">
          CargoDoc is a secure, serverless document parsing assistant designed
          for single-user offline workflows. It is a static web app that runs
          entirely inside the browser sandbox and makes no requests to external
          servers or CDNs.
        </p>

        <div className="grid grid-cols-2 gap-4 max-w-md pt-2 text-xs font-medium">
          <div className="flex flex-col gap-1 border-r border-border/50 pr-4">
            <span className="text-muted-foreground text-[10px] uppercase font-semibold">
              Application Version
            </span>
            <span className="text-foreground font-mono">
              {packageJson.version} (Stable)
            </span>
          </div>
          <div className="flex flex-col gap-1 pl-2">
            <span className="text-muted-foreground text-[10px] uppercase font-semibold">
              PDF Engine
            </span>
            <span className="text-foreground font-mono">
              pdf.js (Local)
            </span>
          </div>
          <div className="flex flex-col gap-1 border-r border-border/50 pr-4 pt-2">
            <span className="text-muted-foreground text-[10px] uppercase font-semibold">
              OCR Provider
            </span>
            <span className="text-foreground font-mono">
              Tesseract.js (Local, Offline)
            </span>
          </div>
          <div className="flex flex-col gap-1 pl-2 pt-2">
            <span className="text-muted-foreground text-[10px] uppercase font-semibold">
              Privacy Level
            </span>
            <span className="text-emerald-500 flex items-center gap-1 font-semibold">
              <CheckCircle size={12} /> Local-Only
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
