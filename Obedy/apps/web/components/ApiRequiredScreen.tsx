"use client";

import Link from "next/link";

export function ApiRequiredScreen() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 rounded-2xl bg-slate-50 p-8 text-center">
      <h2 className="text-lg font-semibold text-slate-800">Нужен запущенный API</h2>
      <p className="max-w-sm text-sm text-slate-600">
        Админка и вход по коду работают только при подключённом backend. Отключите mock-режим и укажите{" "}
        <code className="rounded bg-slate-200 px-1">NEXT_PUBLIC_API_BASE_URL</code>.
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <Link
          href="/"
          className="rounded-xl bg-brand-deep px-4 py-2 text-sm font-medium text-white hover:bg-brand-accent"
        >
          На главную
        </Link>
        <Link
          href="/menu"
          className="rounded-xl border border-brand-soft bg-white px-4 py-2 text-sm font-medium text-brand-deep hover:bg-brand-surface"
        >
          К меню (mock)
        </Link>
      </div>
    </div>
  );
}
