"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import {
  LayoutGrid,
  ArrowUpRight,
  ArrowDownLeft,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
  Sun,
  Moon,
  Monitor,
  HardDrive,
} from "lucide-react";
import { cn } from "@/utils/cn";
import packageJson from "../../package.json";

const NAV_ITEMS = [
  { name: "Overview", href: "/", icon: LayoutGrid },
  { name: "Export", href: "/export", icon: ArrowUpRight },
  { name: "Import", href: "/import", icon: ArrowDownLeft },
  { name: "Settings", href: "/settings", icon: Settings },
] as const;

const COLLAPSED_KEY = "cargodoc_sidebar_collapsed";

function isActivePath(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  // Restore the saved sidebar state after mount (localStorage is client-only).
  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setCollapsed(localStorage.getItem(COLLAPSED_KEY) === "1");
    } catch {
      // Storage blocked: keep the default.
    }
  }, []);

  const toggleCollapsed = useCallback(() => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(COLLAPSED_KEY, next ? "1" : "0");
      } catch {
        // Storage blocked: state just won't persist.
      }
      return next;
    });
  }, []);

  // Ctrl/Cmd + B toggles the sidebar, like most editors.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        if (window.matchMedia("(min-width: 768px)").matches) toggleCollapsed();
        else setMobileOpen((o) => !o);
      }
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggleCollapsed]);

  // Close the mobile drawer whenever the route changes.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMobileOpen(false);
  }, [pathname]);

  const current = NAV_ITEMS.find((item) => isActivePath(pathname, item.href));

  return (
    <div className="flex h-dvh w-full overflow-hidden">
      {/* Desktop sidebar */}
      <aside
        className={cn(
          "hidden md:flex flex-col shrink-0 border-r border-border bg-sidebar transition-[width] duration-200 ease-out",
          collapsed ? "w-17" : "w-60",
        )}
        aria-label="Primary"
      >
        <SidebarContent
          pathname={pathname}
          collapsed={collapsed}
          onToggle={toggleCollapsed}
        />
      </aside>

      {/* Mobile drawer */}
      <div
        className={cn(
          "md:hidden fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px] transition-opacity",
          mobileOpen ? "opacity-100" : "opacity-0 pointer-events-none",
        )}
        onClick={() => setMobileOpen(false)}
        aria-hidden
      />
      <aside
        className={cn(
          "md:hidden fixed inset-y-0 left-0 z-50 w-64 flex flex-col border-r border-border bg-sidebar shadow-xl transition-transform duration-200 ease-out",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        )}
        aria-label="Primary"
        inert={!mobileOpen}
      >
        <SidebarContent
          pathname={pathname}
          collapsed={false}
          onToggle={() => setMobileOpen(false)}
          mobile
        />
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile top bar */}
        <header className="md:hidden flex items-center gap-3 h-14 px-4 border-b border-border bg-sidebar shrink-0">
          <button
            onClick={() => setMobileOpen(true)}
            className="h-9 w-9 -ml-1.5 inline-flex items-center justify-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground"
            aria-label="Open navigation"
          >
            <Menu size={18} />
          </button>
          <Logo size={26} />
          <span className="font-semibold text-sm tracking-tight">CargoDoc</span>
          {current && (
            <span className="text-sm text-muted-foreground truncate">
              <span className="mx-1.5 text-border">/</span>
              {current.name}
            </span>
          )}
        </header>

        <main className="flex-1 min-h-0 overflow-y-auto scroll-thin">
          {children}
        </main>
      </div>
    </div>
  );
}

function SidebarContent({
  pathname,
  collapsed,
  onToggle,
  mobile = false,
}: {
  pathname: string;
  collapsed: boolean;
  onToggle: () => void;
  mobile?: boolean;
}) {
  const ToggleIcon = mobile ? X : collapsed ? PanelLeftOpen : PanelLeftClose;
  const toggleLabel = mobile
    ? "Close navigation"
    : collapsed
      ? "Expand sidebar (Ctrl+B)"
      : "Collapse sidebar (Ctrl+B)";

  return (
    <>
      {/* Brand + toggle */}
      <div
        className={cn(
          "flex items-center h-14 shrink-0 border-b border-border",
          collapsed ? "flex-col justify-center gap-0 px-0" : "gap-2.5 px-4",
        )}
      >
        {collapsed ? (
          <button
            onClick={onToggle}
            title={toggleLabel}
            aria-label={toggleLabel}
            className="group relative h-9 w-9 inline-flex items-center justify-center rounded-lg hover:bg-accent"
          >
            <span className="group-hover:opacity-0 transition-opacity">
              <Logo size={26} />
            </span>
            <PanelLeftOpen
              size={18}
              className="absolute opacity-0 group-hover:opacity-100 text-muted-foreground transition-opacity"
            />
          </button>
        ) : (
          <>
            <Logo size={28} />
            <div className="flex flex-col leading-tight min-w-0 flex-1">
              <span className="font-semibold text-sm tracking-tight">
                CargoDoc
              </span>
              <span className="text-[11px] text-muted-foreground font-mono">
                v{packageJson.version}
              </span>
            </div>
            <button
              onClick={onToggle}
              title={toggleLabel}
              aria-label={toggleLabel}
              className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <ToggleIcon size={17} />
            </button>
          </>
        )}
      </div>

      {/* Navigation */}
      <nav
        className={cn(
          "flex-1 overflow-y-auto scroll-thin py-3 space-y-0.5",
          collapsed ? "px-2.5" : "px-3",
        )}
      >
        {!collapsed && (
          <div className="px-2 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground/80">
            Workspace
          </div>
        )}
        {NAV_ITEMS.map((item) => {
          const active = isActivePath(pathname, item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              title={collapsed ? item.name : undefined}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group relative flex items-center rounded-lg text-sm font-medium transition-colors",
                collapsed ? "h-10 w-10 justify-center mx-auto" : "h-9 gap-3 px-2.5",
                active
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground",
              )}
            >
              {active && !collapsed && (
                <span className="absolute -left-3 top-2 bottom-2 w-0.75 rounded-r bg-primary" />
              )}
              <Icon size={18} className="shrink-0" />
              {!collapsed && <span className="truncate">{item.name}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Footer: storage note + theme */}
      <div
        className={cn(
          "shrink-0 border-t border-border space-y-3",
          collapsed ? "p-2.5" : "p-3",
        )}
      >
        {!collapsed && (
          <div className="flex items-start gap-2.5 rounded-lg bg-muted px-3 py-2.5">
            <HardDrive size={15} className="text-success shrink-0 mt-0.5" />
            <p className="text-[11px] leading-snug text-muted-foreground">
              <span className="font-medium text-foreground">Runs offline.</span>{" "}
              Files never leave this device; records stay in this browser.
            </p>
          </div>
        )}
        <ThemeSwitcher collapsed={collapsed} />
      </div>
    </>
  );
}

function Logo({ size }: { size: number }) {
  return (
    <span
      className="inline-flex shrink-0 overflow-hidden rounded-md ring-1 ring-border"
      style={{ width: size, height: size }}
    >
      <Image
        src="/cargodoc.png"
        alt=""
        width={size}
        height={size}
        className="h-full w-full object-cover"
        priority
      />
    </span>
  );
}

const THEMES = [
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
  { id: "system", label: "System", icon: Monitor },
] as const;

function ThemeSwitcher({ collapsed }: { collapsed: boolean }) {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  const active = mounted ? theme : undefined;

  if (collapsed) {
    // One button that cycles through the themes.
    const idx = Math.max(0, THEMES.findIndex((t) => t.id === active));
    const Current = THEMES[idx].icon;
    const next = THEMES[(idx + 1) % THEMES.length];
    return (
      <button
        onClick={() => setTheme(next.id)}
        title={`Theme: ${THEMES[idx].label} (switch to ${next.label})`}
        aria-label={`Switch to ${next.label} theme`}
        className="h-10 w-10 mx-auto flex items-center justify-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground"
      >
        <Current size={17} />
      </button>
    );
  }

  return (
    <div
      role="radiogroup"
      aria-label="Theme"
      className="grid grid-cols-3 gap-0.5 rounded-lg bg-muted p-0.5"
    >
      {THEMES.map((t) => {
        const Icon = t.icon;
        const selected = active === t.id;
        return (
          <button
            key={t.id}
            role="radio"
            aria-checked={selected}
            onClick={() => setTheme(t.id)}
            title={t.label}
            className={cn(
              "h-7 inline-flex items-center justify-center gap-1.5 rounded-md text-[11px] font-medium transition-colors",
              selected
                ? "bg-card text-foreground shadow-sm ring-1 ring-border"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon size={13} />
            {t.label}
          </button>
        );
      })}
    </div>
  );
}
