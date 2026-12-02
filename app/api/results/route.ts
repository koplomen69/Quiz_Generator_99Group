import { NextRequest, NextResponse } from "next/server";
import { listResults } from "@/lib/store";

export async function GET() {
  try {
    return NextResponse.json({ results: await listResults() });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to list results" },
      { status: 500 }
    );
  }
}
