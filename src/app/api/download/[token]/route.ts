import { NextResponse } from "next/server";
import { getAuthorizedDownload } from "@/lib/downloads";
import { env } from "@/lib/env";

export const runtime = "nodejs";

export async function GET(_request: Request, context: { params: Promise<{ token: string }> }) {
  try {
    if (!env.DATABASE_URL) return NextResponse.json({ error: "Downloads are temporarily unavailable." }, { status: 503 });
    const { token } = await context.params;
    const file = await getAuthorizedDownload(token);
    if (!file) return NextResponse.json({ error: "This download link is invalid, expired, or has reached its download limit." }, { status: 404 });
    return NextResponse.redirect(file.url, { headers: { "Cache-Control": "no-store, private" } });
  } catch (error) {
    console.error("Download authorization failed:", error);
    return NextResponse.json({ error: "We could not process this download. Please contact support." }, { status: 500 });
  }
}
