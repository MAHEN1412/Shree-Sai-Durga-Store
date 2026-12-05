import { MASTER_CATALOG } from "./masterCatalog";

/** Sub-category position in the owner's list, so the shop shows them in that order. */
const ORDER = new Map<string, number>();
MASTER_CATALOG.forEach((c, ci) => c.subs.forEach((s, si) => ORDER.has(s.name) || ORDER.set(s.name, ci * 100 + si)));
export const subRank = (s: string | null | undefined) => (s ? ORDER.get(s) ?? 9000 : 9999);
