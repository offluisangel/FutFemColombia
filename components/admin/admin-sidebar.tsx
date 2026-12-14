"use client";

import Image from "next/image";
import type React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { ADMIN_NAV_GROUPS } from "@/components/admin/admin-nav";
import { UserNav } from "@/components/admin/user-nav";

function isActive(pathname: string, href: string) {
  if (href === "/admin") return pathname === "/admin";
  return pathname.startsWith(href);
}

function AdminBrand() {
  return (
    <div className="flex items-center gap-3">
      <Image src="/icon.webp" alt="" width={42} height={42} />
      <div>
        <p className="font-mono text-[10px] uppercase tracking-widest text-[color:var(--color-primary)]">
          Panel administrador
        </p>
        <p className="text-xl font-black uppercase italic leading-tight tracking-tight">
          Liga Femenina
        </p>
      </div>
    </div>
  );
}

function SidebarContent({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <div className="flex h-full flex-col">
      <Link
        href="/admin"
        onClick={onNavigate}
        className="border-b border-[color:var(--color-border)]/30 px-5 py-4"
      >
        <AdminBrand />
      </Link>

      <nav className="flex-1 space-y-5 overflow-y-auto p-3" aria-label="Navegación administrativa">
        {ADMIN_NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="mb-2 px-3 font-mono text-[10px] uppercase tracking-[0.16em] text-[color:var(--color-foreground)]/70">
              {group.label}
            </p>
            <div className="space-y-1">
              {group.items.map((item) => {
                const active = isActive(pathname, item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group flex items-center gap-2.5 rounded-md border px-3 py-2.5 text-sm font-medium transition-colors",
                      active
                        ? "border-transparent bg-[var(--admin-lime)] text-[color:var(--color-background)]"
                        : "border-transparent text-[color:var(--color-foreground)]/70 hover:border-[color:var(--color-border)]/40 hover:bg-[color:var(--color-card)]/45 hover:text-[color:var(--color-foreground)]",
                    )}
                  >
                    <item.icon
                      size={16}
                      aria-hidden="true"
                      className={cn(
                        active ? "" : "opacity-70 group-hover:opacity-100",
                      )}
                    />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <UserNav />
    </div>
  );
}

export function AdminSidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <>
      <aside className="sticky top-0 hidden h-dvh w-72 shrink-0 p-4 lg:block">
        <div className="h-full overflow-hidden rounded-lg border border-[color:var(--color-border)]/35 bg-[color:var(--color-card)]/65 shadow-sm backdrop-blur-sm">
          <SidebarContent
            pathname={pathname}
            onNavigate={() => setOpen(false)}
          />
        </div>
      </aside>

      <header className="sticky top-0 z-40 border-b border-[color:var(--color-border)]/25 bg-[color:var(--color-background)]/95 px-4 py-3 backdrop-blur-sm lg:hidden">
        <div className="flex items-center justify-between">
          <AdminBrand />
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button size="icon" variant="outline" className="rounded-full" suppressHydrationWarning>
                <Menu size={18} />
                <span className="sr-only">Abrir menú</span>
              </Button>
            </SheetTrigger>
            <SheetContent
              side="right"
              className="w-[86vw] border-[color:var(--color-border)]/35 bg-[color:var(--color-background)] p-0"
            >
              <SheetHeader className="sr-only">
                <SheetTitle>Menú administrador</SheetTitle>
              </SheetHeader>
              <SidebarContent
                pathname={pathname}
                onNavigate={() => setOpen(false)}
              />
            </SheetContent>
          </Sheet>
        </div>
      </header>
    </>
  );
}
