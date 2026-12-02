import "server-only";
import { headers } from "next/headers";
import { appKindFromUserAgent } from "@/lib/appKind";

export async function getAppKind() {
  return appKindFromUserAgent((await headers()).get("user-agent"));
}
