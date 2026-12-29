import { NextResponse } from "next/server";

/** Pretend payment gateway. It receives the test outcome, never a card number. */
export async function POST(request: Request) {
  const { outcome } = (await request.json().catch(() => ({}))) as { outcome?: string };
  await new Promise((r) => setTimeout(r, 500));
  if (outcome === "decline") {
    return NextResponse.json({ ok: false, reason: "card_declined" }, { status: 402 });
  }
  if (outcome === "server_error") {
    return NextResponse.json({ ok: false, reason: "gateway_error" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
