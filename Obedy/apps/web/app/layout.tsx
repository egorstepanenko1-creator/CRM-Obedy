import "./globals.css";
import type { ReactNode } from "react";
import { ClientErrorBoundary } from "../components/ClientErrorBoundary";
import { UpdateBanner } from "../components/UpdateBanner";
import { Toaster } from "../components/ui/toaster";
import { DevCssGuard } from "../components/dev/DevCssGuard";
import { DevObservationTools } from "../components/dev/DevObservationTools";

export const metadata = {
  title: "Ланч — обеды на завтра",
  description: "Обеды на завтра. Закажите обед с доставкой.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru">
      <head>
        <meta name="theme-color" content="#5BA0BF" />
        <link rel="icon" href="/brand/icon-192.png" />
        <link rel="apple-touch-icon" href="/brand/icon-192.png" />
        <link rel="manifest" href="/manifest.webmanifest" />
      </head>
      <body className="min-h-screen bg-brand-lightBg">
        <div className="mx-auto max-w-6xl px-4 py-6">
          <ClientErrorBoundary>
            <UpdateBanner />
            {children}
            <Toaster />
            <DevCssGuard />
            <DevObservationTools />
          </ClientErrorBoundary>
        </div>
      </body>
    </html>
  );
}

