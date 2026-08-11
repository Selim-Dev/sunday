import { NextResponse, type NextRequest } from "next/server";
import { MAX_BODY_BYTES } from "@/features/forms/constants";
import { allowSubmission } from "@/features/forms/lib/rate-limit";
import { submitLeadForm } from "@/features/forms/api/submit";

// Public endpoint — no session, reads no cookies, sets none.
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;

  // Read the raw body and cap its actual length — a chunked request omits
  // Content-Length, so the header alone can't bound the buffer.
  let text: string;
  try {
    text = await req.text();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request" }, { status: 400 });
  }
  if (text.length > MAX_BODY_BYTES) {
    return NextResponse.json({ ok: false, error: "Payload too large" }, { status: 413 });
  }

  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request" }, { status: 400 });
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (!allowSubmission(ip)) {
    return NextResponse.json(
      { ok: false, error: "Too many requests" },
      { status: 429, headers: { "Retry-After": "60" } },
    );
  }

  const out = await submitLeadForm(slug, raw);
  return NextResponse.json(out.body, { status: out.status });
}
