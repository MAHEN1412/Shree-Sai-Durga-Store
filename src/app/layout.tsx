import type { Metadata, Viewport } from "next";
import "@fontsource/noto-sans-telugu/400.css";
import "@fontsource/noto-sans-telugu/600.css";
import "@fontsource/noto-sans-telugu/700.css";
import "./globals.css";
import { RegisterServiceWorker } from "@/components/RegisterServiceWorker";
import { AppUpdateBanner } from "@/components/AppUpdateBanner";
import { LangRuntime } from "@/components/LangRuntime";
import { LANG_BOOT_SCRIPT } from "@/lib/i18n/runtime";

export const metadata: Metadata = {
  title: { default: "Shree Sai Durga Kirana", template: "%s · Shree Sai Durga Kirana" },
  description: "Order groceries from Shree Sai Durga Kirana and General Store — home delivery, pay online or on delivery.",
  applicationName: "Shree Sai Durga Kirana",
  appleWebApp: { capable: true, title: "SSD Kirana", statusBarStyle: "default" },
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: "#166534",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: LANG_BOOT_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">
        <AppUpdateBanner />
        {children}
        <RegisterServiceWorker />
        <LangRuntime />
      </body>
    </html>
  );
}
