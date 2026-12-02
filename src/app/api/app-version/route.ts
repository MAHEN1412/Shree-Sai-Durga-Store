import { NextResponse } from "next/server";
import { getAppRelease } from "@/lib/server/appRelease";

export const revalidate = 600;

/** The newest Android app build, used by the in-app "Update available" banner. */
export async function GET() {
  return NextResponse.json(await getAppRelease());
}
