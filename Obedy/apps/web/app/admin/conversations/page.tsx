"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "../../../lib/apiClient";
import { safeErrorMessage } from "../../../lib/adminSafeError";

type Conversation = {
  id: string;
  externalUserIdMasked: string;
  peerId: string | null;
  state: string;
  lastMessageAt: string;
  createdAt: string;
};

type Response = { ok: boolean; conversations: Conversation[] };

export default function AdminConversationsPage() {
  const [list, setList] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    apiFetch<Response>("/admin/conversations?limit=50")
      .then((res) => setList(res.conversations ?? []))
      .catch((err) => setError(safeErrorMessage(err, "Не удалось загрузить диалоги. Попробуйте ещё раз.")))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold text-slate-800">VK conversations</h1>
      {error && (
        <div className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-700">
          {error}
          <button type="button" onClick={load} className="ml-2 underline">Повторить</button>
        </div>
      )}
      {loading ? (
        <p className="text-slate-500">Загрузка…</p>
      ) : (
        <div className="overflow-hidden rounded-2xl bg-white shadow-soft">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-brand-soft bg-brand-lightBg">
              <tr>
                <th className="px-4 py-2 font-medium text-slate-700">VK user</th>
                <th className="px-4 py-2 font-medium text-slate-700">State</th>
                <th className="px-4 py-2 font-medium text-slate-700">Last message</th>
                <th className="px-4 py-2 font-medium text-slate-700"></th>
              </tr>
            </thead>
            <tbody>
              {list.map((c) => (
                <tr key={c.id} className="border-b border-brand-soft/50">
                  <td className="px-4 py-2 font-mono text-xs">{c.externalUserIdMasked}</td>
                  <td className="px-4 py-2">{c.state}</td>
                  <td className="px-4 py-2 text-slate-600">{new Date(c.lastMessageAt).toLocaleString()}</td>
                  <td className="px-4 py-2">
                    <Link href={`/admin/conversations/${c.id}`} className="text-brand-deep underline">
                      Open
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {list.length === 0 && (
            <p className="px-4 py-6 text-center text-slate-500">No conversations</p>
          )}
        </div>
      )}
    </div>
  );
}
