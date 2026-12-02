// src/app/api/instructor/register/route.ts
import { NextRequest, NextResponse } from "next/server";
import { registerInstructorSelf } from "@/lib/instructor-auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const res = await registerInstructorSelf(body);
    if (!res.ok) {
      return NextResponse.json({ ok: false, error: res.error }, { status: 400 });
    }
    return NextResponse.json({ ok: true, instructorId: res.instructorId });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 });
  }
}
