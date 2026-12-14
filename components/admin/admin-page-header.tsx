import type React from "react";

export function AdminPageHeader({
  eyebrow = "Panel administrador",
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <header className="admin-heading mb-6 flex flex-wrap items-center justify-between gap-4 border-b pb-5">
      <div className="min-w-0 flex-1 basis-64">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-[color:var(--color-primary)]">
          {eyebrow}
        </p>
        <h1 className="mt-1 text-3xl font-black uppercase leading-none text-[color:var(--color-foreground)] md:text-5xl">
          {title}
        </h1>
        {description && (
          <p className="mt-2 max-w-3xl text-sm text-[color:var(--color-foreground)]/70">
            {description}
          </p>
        )}
      </div>
      {action ? <div className="w-full sm:w-auto">{action}</div> : null}
    </header>
  );
}
