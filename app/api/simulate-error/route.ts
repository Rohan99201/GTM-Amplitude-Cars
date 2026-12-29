import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** Always fails, so Amplitude's network tracking has something to capture. */
export function GET() {
  return NextResponse.json({ error: "Simulated failure from the Test lab" }, { status: 500 });
}
