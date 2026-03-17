"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

type Props = {
  href?: string;
  label?: string;
  className?: string;
};

export function BackButton({ href, label = "Назад", className = "" }: Props) {
  const router = useRouter();
  const baseClass =
    "rounded-full bg-brand-soft px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-soft hover:bg-brand-accent hover:text-white";

  if (href) {
    return (
      <Link href={href} className={`${baseClass} ${className}`.trim()}>
        ← {label}
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={() => router.back()}
      className={`${baseClass} ${className}`.trim()}
    >
      ← {label}
    </button>
  );
}
