 "use client";

 import { FormEvent, useEffect, useState } from "react";
 import Link from "next/link";
 import { AppShell } from "../../components/layout/AppShell";
 import { Button } from "../../components/ui/button";
 import { Card, CardContent } from "../../components/ui/card";
 import { Input } from "../../components/ui/input";
 import { PhoneInputRU, normalizePhoneRU } from "../../components/forms/PhoneInputRU";
 import { UI_TEXT } from "../../lib/i18n";
 import { getMe } from "../../lib/publicApi";
 import { submitSubscriptionLead } from "../../lib/publicApi";
 import { toast } from "../../hooks/use-toast";
 import { CalendarDays, Package, Truck } from "lucide-react";

export default function SubscriptionPage() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [comment, setComment] = useState("");
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [consentError, setConsentError] = useState(false);

  useEffect(() => {
    getMe()
      .then((me) => {
        if (me?.profile?.name) setName(me.profile.name);
        if (me?.user?.phone) setPhone(normalizePhoneRU(me.user.phone));
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setConsentError(false);
    if (!consent) {
      setConsentError(true);
      toast({ title: UI_TEXT.subscriptionConsentRequired });
      return;
    }
    const nameTrim = name.trim();
    const normalizedPhone = normalizePhoneRU(phone || "");
    if (!nameTrim || normalizedPhone.replace(/\D/g, "").length < 11) {
      toast({ title: UI_TEXT.subscriptionNamePhoneRequired });
      return;
    }
    setSubmitting(true);
    try {
      await submitSubscriptionLead({ name: nameTrim, phone: normalizedPhone, consent: true });
      setSuccess(true);
      toast({ title: UI_TEXT.subscriptionLeadSuccess });
      setComment("");
      setConsent(false);
    } catch {
      toast({ title: `${UI_TEXT.subscriptionLeadFailed}. ${UI_TEXT.subscriptionLeadRetry}` });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell title={UI_TEXT.subscriptionTitle} screen="subscribe" backHref="/menu">
      <div className="space-y-6 pb-8">
        {/* A) Что такое подписка */}
        <Card>
          <CardContent className="p-5">
            <h2 className="text-sm font-semibold mb-2">{UI_TEXT.subscriptionWhat}</h2>
            <p className="text-sm text-muted-foreground">{UI_TEXT.subscriptionWhatText}</p>
            <p className="mt-3 text-xs text-amber-600 dark:text-amber-400">{UI_TEXT.subscriptionDisclaimer}</p>
          </CardContent>
        </Card>

        {/* B) Как это будет работать */}
        <Card>
          <CardContent className="p-5">
            <h2 className="text-sm font-semibold mb-4">{UI_TEXT.subscriptionHow}</h2>
            <ul className="space-y-4">
              <li className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <CalendarDays className="h-4 w-4" />
                </span>
                <span className="text-sm pt-1">{UI_TEXT.subscriptionStep1}</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Package className="h-4 w-4" />
                </span>
                <span className="text-sm pt-1">{UI_TEXT.subscriptionStep2}</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Truck className="h-4 w-4" />
                </span>
                <span className="text-sm pt-1">{UI_TEXT.subscriptionStep3}</span>
              </li>
            </ul>
          </CardContent>
        </Card>

        {/* C) Лид-форма */}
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
                  <Input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Имя"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1">{UI_TEXT.phoneLabel}</label>
                  <PhoneInputRU
                    value={phone}
                    onChange={(norm) => setPhone(norm)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1">{UI_TEXT.commentOptional}</label>
                  <textarea
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder={UI_TEXT.subscriptionCommentPlaceholder}
                    className="h-20 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                    rows={3}
                  />
                </div>
                <label
                  className={`flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2.5 text-sm ${
                    consentError ? "border-destructive bg-destructive/5" : "border-input"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => {
                      setConsent(e.target.checked);
                      setConsentError(false);
                    }}
                    className="mt-0.5 h-4 w-4 rounded border-input"
                  />
                  <span>{UI_TEXT.subscriptionConsent}</span>
                </label>
                <p className="text-xs text-muted-foreground">{UI_TEXT.subscriptionConsentHint}</p>
                <Button type="submit" disabled={submitting} className="w-full h-11">
                  {submitting ? UI_TEXT.submitting : (UI_TEXT.subscriptionLeadCta ?? UI_TEXT.subscriptionLeadForm)}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}

        {/* D) FAQ (optional) */}
        <Card>
          <CardContent className="p-5">
            <h2 className="text-sm font-semibold mb-3">Частые вопросы</h2>
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="font-medium text-muted-foreground">Когда запустите подписку?</dt>
                <dd className="mt-1 text-muted-foreground">Сейчас мы готовим условия и календарь. Оставьте заявку — сообщим о старте первыми.</dd>
              </div>
              <div>
                <dt className="font-medium text-muted-foreground">Можно ли отменить или поставить на паузу?</dt>
                <dd className="mt-1 text-muted-foreground">Да, условия подписки позволят ставить доставки на паузу и отменять по правилам сервиса.</dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
