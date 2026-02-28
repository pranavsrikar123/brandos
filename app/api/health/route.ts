import { NextResponse } from "next/server";

export async function GET() {
  const groqConfigured = !!process.env.GROQ_API_KEY;
  return NextResponse.json({
    status: "ok",
    groqConfigured,
  });
}
