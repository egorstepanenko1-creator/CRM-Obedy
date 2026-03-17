"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { AppShell } from "../../components/layout/AppShell";
import { Button } from "../../components/ui/button";
import { Card, CardContent } from "../../components/ui/card";
import { Input } from "../../components/ui/input";
import { PhoneInputRU, normalizePhoneRU } from "../../components/forms/PhoneInputRU";
import { UI_TEXT } from "../../lib/i18n";
import { getMe, updateProfile } from "../../lib/publicApi";
import { getClientToken, useClientAuth } from "../../lib/clientAuth";
import { toast } from "../../hooks/use-toast";

const PROFILE_DRAFT_KEY = "client_profile_draft";
const RECENT_ADDRESSES_KEY = "recent_addresses";
const NOTIFICATION_PREFS_KEY = "client_notification_prefs";
const MAX_RECENT = 8;

type NotificationPrefs = {
  menuReminder: boolean;
  orderCloseReminder: boolean;
  orderStatus: boolean;
};

function loadNotificationPrefs(): NotificationPrefs {
  if (typeof window === "undefined") return { menuReminder: true, orderCloseReminder: true, orderStatus: true };
  try {
    const raw = window.localStorage.getItem(NOTIFICATION_PREFS_KEY);
    if (!raw) return { menuReminder: true, orderCloseReminder: true, orderStatus: true };
    const p = JSON.parse(raw) as Partial<NotificationPrefs>;
    return {
      menuReminder: p.menuReminder ?? true,
      orderCloseReminder: p.orderCloseReminder ?? true,
      orderStatus: p.orderStatus ?? true,
    };
  } catch {
    return { menuReminder: true, orderCloseReminder: true, orderStatus: true };
  }
}

function saveNotificationPrefs(prefs: NotificationPrefs) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(NOTIFICATION_PREFS_KEY, JSON.stringify(prefs));
}

function loadRecentAddresses(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RECENT_ADDRESSES_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw) as unknown;
    return Array.isArray(arr) ? arr.filter((x): x is string => typeof x === "string").slice(0, MAX_RECENT) : [];
  } catch {
    return [];
  }
}

function addRecentAddress(addr: string) {
  if (typeof window === "undefined" || !addr.trim()) return;
  const trimmed = addr.trim();
  const prev = loadRecentAddresses();
  const next = [trimmed, ...prev.filter((a) => a !== trimmed)].slice(0, MAX_RECENT);
  window.localStorage.setItem(RECENT_ADDRESSES_KEY, JSON.stringify(next));
}

export default function ProfilePage() {
  const { token, loading: authLoading, setToken } = useClientAuth();
  const [name, setName] = useState("");
  const [defaultAddress, setDefaultAddress] = useState("");
  const [recentAddresses, setRecentAddresses] = useState<string[]>([]);
  const [notifPrefs, setNotifPrefs] = useState<NotificationPrefs>(loadNotificationPrefs);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [saveLoading, setSaveLoading] = useState(false);
  const [phone, setPhone] = useState("");

  const loadProfile = useCallback(async () => {
    if (!getClientToken()) return;
    setProfileLoading(true);
    setProfileError(null);
    try {
      const me = await getMe();
      if (me?.profile?.name != null) setName(me.profile.name);
      if (me?.profile?.defaultAddress != null) setDefaultAddress(me.profile.defaultAddress);
      if (me?.user?.phone) setPhone(normalizePhoneRU(me.user.phone));
    } catch {
      setProfileError(UI_TEXT.profileLoadFailed);
    } finally {
      setProfileLoading(false);
    }
  }, []);

  useEffect(() => {
    setRecentAddresses(loadRecentAddresses());
  }, []);

  useEffect(() => {
    if (!authLoading && token) {
      void loadProfile();
    } else if (!authLoading && !token) {
      const draft = typeof window !== "undefined" ? window.localStorage.getItem(PROFILE_DRAFT_KEY) : null;
      if (draft) {
        try {
          const p = JSON.parse(draft) as { name?: string; address?: string };
          if (p.name) setName(p.name);
          if (p.address) setDefaultAddress(p.address);
        } catch {
          //
        }
      }
      setProfileLoading(false);
    }
  }, [authLoading, token, loadProfile]);

  const handleSaveAccount = async () => {
    setSaveLoading(true);
    try {
      await updateProfile({ name: name.trim() || undefined, defaultAddress: defaultAddress.trim() || undefined });
      if (typeof window !== "undefined") {
        window.localStorage.setItem(
          PROFILE_DRAFT_KEY,
          JSON.stringify({ name: name.trim(), address: defaultAddress.trim() })
        );
        if (defaultAddress.trim()) addRecentAddress(defaultAddress.trim());
        setRecentAddresses(loadRecentAddresses());
      }
      toast({ title: UI_TEXT.saved });
    } catch {
      toast({ title: UI_TEXT.profileSaveFailed });
    } finally {
      setSaveLoading(false);
    }
  };

  const setNotif = (key: keyof NotificationPrefs, value: boolean) => {
    const next = { ...notifPrefs, [key]: value };
    setNotifPrefs(next);
    saveNotificationPrefs(next);
  };

  if (!token && !authLoading) {
    return (
      <AppShell title={UI_TEXT.profileTitle} screen="profile" backHref="/menu">
        <Card>
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground mb-4">{UI_TEXT.needLogin}</p>
            <Button asChild className="w-full">
              <Link href="/auth?next=/profile">{UI_TEXT.logIn}</Link>
            </Button>
          </CardContent>
        </Card>
      </AppShell>
    );
  }

  return (
    <AppShell title={UI_TEXT.profileTitle} screen="profile" backHref="/menu">
      <div className="space-y-6 pb-8">
        {profileError && (
          <Card className="border-destructive/50">
            <CardContent className="p-5">
              <p className="text-sm text-destructive">{profileError}</p>
              <Button variant="outline" size="sm" className="mt-2" onClick={() => loadProfile()}>
                {UI_TEXT.retry}
              </Button>
            </CardContent>
          </Card>
        )}

        {profileLoading && (
          <p className="text-sm text-muted-foreground">Загрузка профиля…</p>
        )}

        {!profileLoading && (
          <>
            {/* A) Аккаунт */}
            <Card>
              <CardContent className="p-5">
                <h2 className="text-sm font-semibold mb-3">{UI_TEXT.account}</h2>
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-muted-foreground mb-1">{UI_TEXT.phoneLabel}</label>
                    <PhoneInputRU value={phone} onChange={() => {}} readOnly className="bg-muted/50" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-muted-foreground mb-1">{UI_TEXT.nameLabel}</label>
                    <Input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Имя"
                    />
                  </div>
                  <Button onClick={handleSaveAccount} disabled={saveLoading} className="w-full">
                    {saveLoading ? "…" : UI_TEXT.save}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* B) Адрес доставки */}
            <Card>
              <CardContent className="p-5">
                <h2 className="text-sm font-semibold mb-3">{UI_TEXT.deliveryAddress}</h2>
                <p className="text-xs text-muted-foreground mb-2">{UI_TEXT.defaultAddressHint}</p>
                {recentAddresses.length > 0 && (
                  <ul className="mb-3 space-y-2">
                    {recentAddresses.slice(0, 5).map((addr) => (
                      <li key={addr} className="flex items-center justify-between gap-2 rounded-lg border bg-muted/30 px-3 py-2">
                        <span className="text-sm truncate flex-1 min-w-0">{addr.length > 40 ? addr.slice(0, 40) + "…" : addr}</span>
                        <Button type="button" variant="ghost" size="sm" onClick={() => setDefaultAddress(addr)}>
                          {UI_TEXT.selectAddress}
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
                <Input
                  value={defaultAddress}
                  onChange={(e) => setDefaultAddress(e.target.value)}
                  placeholder={UI_TEXT.addressPlaceholder}
                  className="mb-3"
                />
                <Button onClick={handleSaveAccount} disabled={saveLoading} variant="outline" className="w-full">
                  {saveLoading ? "…" : UI_TEXT.save}
                </Button>
              </CardContent>
            </Card>

            {/* C) Уведомления */}
            <Card>
              <CardContent className="p-5">
                <h2 className="text-sm font-semibold mb-3">{UI_TEXT.notifications}</h2>
                <div className="space-y-3">
                  <label className="flex items-center justify-between gap-3 cursor-pointer">
                    <span className="text-sm">{UI_TEXT.notifyMenu}</span>
                    <input
                      type="checkbox"
                      checked={notifPrefs.menuReminder}
                      onChange={(e) => setNotif("menuReminder", e.target.checked)}
                      className="h-4 w-4 rounded border-input"
                    />
                  </label>
                  <label className="flex items-center justify-between gap-3 cursor-pointer">
                    <span className="text-sm">{UI_TEXT.notifyOrderClose}</span>
                    <input
                      type="checkbox"
                      checked={notifPrefs.orderCloseReminder}
                      onChange={(e) => setNotif("orderCloseReminder", e.target.checked)}
                      className="h-4 w-4 rounded border-input"
                    />
                  </label>
                  <label className="flex items-center justify-between gap-3 cursor-pointer">
                    <span className="text-sm">{UI_TEXT.notifyOrderStatus}</span>
                    <input
                      type="checkbox"
                      checked={notifPrefs.orderStatus}
                      onChange={(e) => setNotif("orderStatus", e.target.checked)}
                      className="h-4 w-4 rounded border-input"
                    />
                  </label>
                </div>
              </CardContent>
            </Card>

            {/* D) Поддержка */}
            <Card>
              <CardContent className="p-5">
                <h2 className="text-sm font-semibold mb-3">{UI_TEXT.support}</h2>
                <div className="space-y-2">
                  <button
                    type="button"
                    className="block w-full text-left text-sm text-muted-foreground hover:text-foreground py-1"
                  >
                    {UI_TEXT.contactSupport}
                  </button>
                  <button
                    type="button"
                    className="block w-full text-left text-sm text-muted-foreground hover:text-foreground py-1"
                  >
                    {UI_TEXT.termsOfUse}
                  </button>
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </AppShell>
  );
}
