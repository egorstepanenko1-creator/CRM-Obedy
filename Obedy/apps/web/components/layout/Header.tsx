"use client";

import * as React from "react";
import Link from "next/link";
import { cn } from "../../lib/utils";
import { BrandLogo } from "../brand/BrandLogo";

type HeaderProps = React.ComponentProps<"header"> & {
  title: string;
  backHref?: string;
};

export function Header({ title, backHref, className, children, ...props }: HeaderProps) {
  return (
    <header
      className={cn(
        "sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-background px-4",
        className
      )}
      {...props}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <BrandLogo size={28} showText asLink className="text-sm font-medium shrink-0" />
        {backHref && (
          <Link href={backHref} className="rounded-lg p-1 -ml-1 shrink-0 text-muted-foreground hover:text-foreground self-center" aria-label="Назад">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </Link>
        )}
        <h1 className="truncate text-lg font-semibold text-foreground min-w-0">{title}</h1>
      </div>
      {children}
    </header>
  );
}
