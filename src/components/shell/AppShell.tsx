"use client";

import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Menu } from "lucide-react";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/ui";
import { MobileClose, Sidebar } from "./Sidebar";

const ShellContext = createContext<{ openSidebar: () => void }>({ openSidebar: () => {} });
export const useShell = () => useContext(ShellContext);

export function AppShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  // In a lesson the whiteboard gets the whole width; the sidebar slides in on demand.
  const immersive = path.startsWith("/learn/");

  useEffect(() => setOpen(false), [path]);

  // The page a lesson video is recorded from is the board alone.
  if (path.startsWith("/render/")) return <>{children}</>;

  return (
    <ShellContext.Provider value={{ openSidebar: () => setOpen(true) }}>
      <div className="print-flow flex h-dvh overflow-hidden">
        <aside
          className={cn(
            "no-print fixed inset-y-0 left-0 z-40 w-[264px] shrink-0 border-r border-line bg-surface transition-transform motion-reduce:transition-none",
            !immersive && "lg:static lg:translate-x-0",
            open ? "translate-x-0 shadow-[0_24px_60px_-20px_rgb(11_12_14/0.35)]" : "-translate-x-full",
          )}
        >
          <div className={cn(!immersive && "lg:hidden")}>
            <MobileClose onClick={() => setOpen(false)} />
          </div>
          <Sidebar onNavigate={() => setOpen(false)} />
        </aside>
        {open && <div className={cn("fixed inset-0 z-30 bg-fg/25", !immersive && "lg:hidden")} onClick={() => setOpen(false)} />}

        <div className="print-flow flex min-w-0 flex-1 flex-col">
          <div className="no-print flex h-14 shrink-0 items-center gap-2 border-b border-line bg-surface px-2 lg:hidden">
            <button aria-label="Open menu" onClick={() => setOpen(true)} className="grid h-11 w-11 place-items-center rounded-lg text-muted hover:bg-fg/[0.06] hover:text-fg">
              <Menu size={18} />
            </button>
            <Logo size={20} />
            <span className="text-[15px] font-medium tracking-[-0.01em]">ConceptAI</span>
          </div>
          <main className="print-flow min-h-0 flex-1 overflow-y-auto">{children}</main>
        </div>
      </div>
    </ShellContext.Provider>
  );
}
