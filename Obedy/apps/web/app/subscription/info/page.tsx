"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { AppShell } from "../../../components/layout/AppShell";
import { Button } from "../../../components/ui/button";
import { Card, CardContent } from "../../../components/ui/card";
import { Input } from "../../../components/ui/input";
import { UI_TEXT } from "../../../lib/i18n";
import { submitSubscriptionLead } from "../../../lib/publicApi";
import { toast } from "../../../hooks/use-toast";

const BENEFITS = [
  "Фиксированная цена на бокс",
  "2 доставки в неделю",
  "Возможность менять блюда",
  "Пауза и отмена в любое время",
  "Дополнительные бонусы",
];

export default function SubscriptionInfoPage() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [consentError, setConsentError] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setConsentError(false);
    if (!consent) {
      setConsentError(true);
      toast({ title: UI_TEXT.subscriptionConsentRequired });
      return;
    }
    if (!name.trim() || !phone.trim()) {
      toast({ title: UI_TEXT.subscriptionNamePhoneRequired });
      return;
    }
    setSubmitting(true);
    try {
      await submitSubscriptionLead({ name: name.trim(), phone: phone.trim(), consent: true });
      setSuccess(true);
      toast({ title: UI_TEXT.subscriptionLeadSuccess });
    } catch {
      toast({ title: UI_TEXT.subscriptionLeadFailed });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell title="Подписка на обеды" screen="subscribe" backHref="/subscription">
      <div className="space-y-6 pb-8">
        <Card>
          <CardContent className="p-5">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Что будет</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {BENEFITS.map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <span className="text-primary">•</span>
                  {item}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        {success ? (
          <Card>
            <CardContent className="p-5 text-center">
              <p className="text-sm font-medium">{UI_TEXT.subscriptionWeWillNotify}</p>
              <Button asChild className="mt-4">
                <Link href="/menu">{UI_TEXT.subscriptionBackToMenu}</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="p-5">
              <h2 className="text-sm font-semibold mb-4">{UI_TEXT.subscriptionLeadForm}</h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1">{UI_TEXT.nameLabel}</label>
                  <Input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Имя" required />
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1">{UI_TEXT.phoneLabel}</label>
                  <Input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+7 ..." required />
                </div>
                <label
                  className={`flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2.5 text-sm ${
                    consentError ? "border-destructive bg-destructive/5" : "border-input"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => { setConsent(e.target.checked); setConsentError(false); }}
                    className="mt-0.5 h-4 w-4 rounded border-input"
                  />
                  <span>Я согласен(а) на обработку персональных данных</span>
                </label>
                <p className="text-xs text-muted-foreground">{UI_TEXT.subscriptionConsentHint}</p>
                <Button type="submit" disabled={submitting || !consent} className="w-full h-11">
                  {submitting ? UI_TEXT.submitting : UI_TEXT.subscriptionLeadForm}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}

        <p className="text-center">
          <Link href="/menu" className="text-sm text-primary underline">
            ← {UI_TEXT.subscriptionBackToMenu}
          </Link>
        </p>
      </div>
    </AppShell>
  );
}
