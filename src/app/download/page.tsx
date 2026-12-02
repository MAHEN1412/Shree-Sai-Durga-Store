import QRCode from "qrcode";
import Link from "next/link";
import { getAppRelease } from "@/lib/server/appRelease";

export const metadata = { title: "Download the app" };
export const revalidate = 600;

/** Public page to share with customers: download buttons and QR codes for the Android apps. */
export default async function DownloadPage() {
  const app = await getAppRelease();
  const qr = await QRCode.toString(app.customerUrl, { type: "svg", margin: 1, width: 220 });
  const qrAdmin = await QRCode.toString(app.adminUrl, { type: "svg", margin: 1, width: 160 });

  return (
    <div className="mx-auto w-full max-w-md flex-1 space-y-5 px-4 py-8">
      <div className="text-center">
        <img src="/icons/icon-192.png" alt="" className="mx-auto h-16 w-16 rounded-2xl" />
        <h1 className="mt-3 text-2xl font-bold">Shree Sai Durga Kirana</h1>
        <p className="text-stone-500">Order groceries from home on your Android phone.</p>
      </div>

      <div className="card space-y-4 p-5 text-center">
        <h2 className="text-lg font-bold">📱 SSD Kirana app (customers)</h2>
        <a href={app.customerUrl} className="btn btn-primary w-full py-3 text-base">
          ⬇ Download app {app.version && `(v${app.version})`}
        </a>
        <div className="mx-auto w-48" dangerouslySetInnerHTML={{ __html: qr }} />
        <p className="text-xs text-stone-500">Scan with another phone&apos;s camera to download.</p>
        <ol className="space-y-1 text-left text-sm text-stone-700">
          <li>1. Tap <b>Download app</b>.</li>
          <li>2. Open the downloaded file → <b>Install</b>.</li>
          <li>3. If asked, allow &quot;install unknown apps&quot;, and tap <b>Install anyway</b> if Play Protect warns.</li>
        </ol>
        <Link href="/" className="block text-sm text-brand-700">
          Or order on the website →
        </Link>
      </div>

      <details className="card p-4 text-center">
        <summary className="cursor-pointer text-sm font-semibold text-stone-600">Shop owner / staff: SSD Admin app</summary>
        <a href={app.adminUrl} className="btn mt-3 w-full bg-indigo-600 py-3 text-white">
          ⬇ Download SSD Admin {app.version && `(v${app.version})`}
        </a>
        <div className="mx-auto mt-3 w-40" dangerouslySetInnerHTML={{ __html: qrAdmin }} />
      </details>
    </div>
  );
}
