import type { Metadata, Viewport } from "next";
import "./globals.css";
import { RegisterServiceWorker } from "@/components/RegisterServiceWorker";
import { AppUpdateBanner } from "@/components/AppUpdateBanner";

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
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <AppUpdateBanner />
        {children}
        <RegisterServiceWorker />
      </body>
    </html>
  );
}
