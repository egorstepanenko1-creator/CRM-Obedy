"use client";

import Link from "next/link";
import { VK_URL, PHONE } from "../lib/clientEnv";

type ApiErrorStateProps = {
  title: string;
  message: string;
  isNetwork?: boolean;
  onRetry?: () => void;
};

export function ApiErrorState({ title, message, isNetwork, onRetry }: ApiErrorStateProps) {
  return (
    <div className="rounded-xl border border-brand-soft bg-brand-surface p-6 text-center">
      <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
      <p className="mt-1 text-sm text-slate-600">{message}</p>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="rounded-xl bg-brand-deep px-4 py-2 text-sm font-medium text-white hover:bg-brand-accent"
          >
            Повторить
          </button>
        )}
        {isNetwork && VK_URL && (
          <a
            href={VK_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-xl border border-brand-soft bg-white px-4 py-2 text-sm font-medium text-brand-deep hover:bg-brand-surface"
          >
            Заказать в VK
          </a>
        )}
        {isNetwork && PHONE && (
          <a
            href={`tel:${PHONE.replace(/\D/g, "").replace(/^8/, "7")}`}
            className="rounded-xl border border-brand-soft bg-white px-4 py-2 text-sm font-medium text-brand-deep hover:bg-brand-surface"
          >
            Позвонить
          </a>
        )}
      </div>
    </div>
  );
}
