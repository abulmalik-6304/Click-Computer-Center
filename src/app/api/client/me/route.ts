// src/app/api/client/me/route.ts
import { NextResponse } from "next/server";
import { getServerClientSession } from "@/lib/client-auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getServerClientSession();
  if (!session) {
    return NextResponse.json({ authenticated: false, customer: null });
  }
  return NextResponse.json({
    authenticated: true,
    customer: {
      customerId: session.customerId,
      fullName: session.fullName,
      email: session.email,
    },
  });
}
