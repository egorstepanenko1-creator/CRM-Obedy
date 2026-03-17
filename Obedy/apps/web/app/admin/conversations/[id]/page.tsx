"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { apiFetch } from "../../../../lib/apiClient";
import { safeErrorMessage } from "../../../../lib/adminSafeError";

type Message = {
  id: string;
  direction: string;
  kind: string;
  text: string;
  createdAt: string;
};

type Conversation = {
  id: string;
  externalUserIdMasked: string;
  peerId: string | null;
  state: string;
  lastMessageAt: string;
  messages: Message[];
};

type Response = { ok: boolean; conversation: Conversation };

export default function AdminConversationDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const [conv, setConv] = useState<Conversation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [sending, setSending] = useState(false);

  const load = () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    apiFetch<Response>(`/admin/conversations/${id}`)
      .then((res) => setConv(res.conversation))
      .catch((err) => setError(safeErrorMessage(err, "Не удалось загрузить диалог. Попробуйте ещё раз.")))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [id]);

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    setSending(true);
    try {
      await apiFetch(`/admin/conversations/${id}/reply`, {
        method: "POST",
        body: JSON.stringify({ text: replyText.trim() }),
      });
      setReplyText("");
      load();
    } catch (err) {
      setError(safeErrorMessage(err, "Не удалось отправить сообщение. Попробуйте ещё раз."));
    } finally {
      setSending(false);
    }
  };

  if (loading || !conv) {
    return (
      <div className="space-y-4">
        <Link href="/admin/conversations" className="text-brand-deep underline">
          ← Conversations
        </Link>
        {loading && <p className="text-slate-500">Загрузка…</p>}
        {error && (
          <p className="text-red-600">
            {error}
            <button type="button" onClick={load} className="ml-2 underline">Повторить</button>
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Link href="/admin/conversations" className="text-brand-deep underline">
        ← Conversations
      </Link>
      <div className="rounded-2xl bg-brand-surface p-4 shadow-soft">
        <p className="text-sm text-slate-600">VK user: {conv.externalUserIdMasked}</p>
        <p className="text-sm text-slate-600">State: {conv.state}</p>
      </div>
      <div className="rounded-2xl bg-white p-4 shadow-soft">
        <h2 className="mb-2 text-sm font-semibold text-slate-700">Messages</h2>
        <ul className="space-y-2">
          {conv.messages.map((m) => (
            <li
              key={m.id}
              className={`rounded-lg px-3 py-2 text-sm ${
                m.direction === "INBOUND"
                  ? "bg-brand-soft/50 text-slate-800"
                  : "ml-4 bg-brand-lightBg text-slate-700"
              }`}
            >
              <span className="text-xs text-slate-500">
                {m.direction} · {new Date(m.createdAt).toLocaleString()}
              </span>
              <p className="mt-1">{m.text}</p>
            </li>
          ))}
        </ul>
      </div>
      <form onSubmit={handleReply} className="flex gap-2">
        <input
          type="text"
          value={replyText}
          onChange={(e) => setReplyText(e.target.value)}
          placeholder="Reply (will be sent via n8n)"
          className="flex-1 rounded-xl border border-brand-soft bg-white px-3 py-2 text-sm"
          maxLength={2000}
        />
        <button
          type="submit"
          disabled={sending || !replyText.trim()}
          className="rounded-xl bg-brand-deep px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {sending ? "Sending..." : "Send"}
        </button>
      </form>
    </div>
  );
}
