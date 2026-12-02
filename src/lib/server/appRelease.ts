import "server-only";

const REPO = "MAHEN1412/Shree-Sai-Durga-Store";
const BASE = `https://github.com/${REPO}/releases/download/android-apps`;

export type AppRelease = { build: number; version: string; adminUrl: string; customerUrl: string };

/** Latest published Android apps (from the GitHub release). Cached for 10 minutes. */
export async function getAppRelease(): Promise<AppRelease> {
  let build = 0;
  try {
    const res = await fetch(`https://api.github.com/repos/${REPO}/releases/tags/android-apps`, {
      headers: { Accept: "application/vnd.github+json" },
      next: { revalidate: 600 },
    });
    if (res.ok) {
      const r = (await res.json()) as { name?: string };
      build = Number(r.name?.match(/build (\d+)/)?.[1] ?? 0);
    }
  } catch {
    /* offline: no update banner */
  }
  return {
    build,
    version: build ? `1.0.${build}` : "",
    adminUrl: `${BASE}/SSD-Admin.apk`,
    customerUrl: `${BASE}/SSD-Kirana-customer.apk`,
  };
}
