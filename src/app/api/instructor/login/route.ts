// src/app/api/instructor/login/route.ts
import { NextRequest, NextResponse } from "next/server";
import {
  authenticateInstructor,
  INSTRUCTOR_COOKIE_NAME,
  signInstructorSession,
} from "@/lib/instructor-auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const auth = await authenticateInstructor(body.email, body.password);
    if (!auth.ok || !auth.session) {
      return NextResponse.json(
        { ok: false, error: auth.error || "Login failed" },
        { status: 401 }
      );
    }

    const token = signInstructorSession(auth.session);
    const res = NextResponse.json({ ok: true, instructor: auth.session });
    res.cookies.set(INSTRUCTOR_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
      secure: process.env.NODE_ENV === "production",
    });
    return res;
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 });
  }
}
