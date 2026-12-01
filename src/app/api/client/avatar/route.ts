// src/app/api/client/avatar/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getServerClientSession } from "@/lib/client-auth";
import {
  uploadFile,
  generateKey,
  ALLOWED_IMAGE_TYPES,
  MAX_IMAGE_SIZE,
} from "@/lib/r2-client";

export const revalidate = 0;
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const session = await getServerClientSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const missingVars: string[] = [];
  if (!process.env.R2_ACCOUNT_ID) missingVars.push("R2_ACCOUNT_ID");
  if (!process.env.R2_ACCESS_KEY_ID) missingVars.push("R2_ACCESS_KEY_ID");
  if (!process.env.R2_SECRET_ACCESS_KEY) missingVars.push("R2_SECRET_ACCESS_KEY");
  if (!process.env.R2_BUCKET_NAME) missingVars.push("R2_BUCKET_NAME");
  if (!process.env.R2_ENDPOINT) missingVars.push("R2_ENDPOINT");

  if (missingVars.length > 0) {
    return NextResponse.json(
      { error: `Missing env vars: ${missingVars.join(", ")}` },
      { status: 500 }
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json(
        { error: "No photo file provided / ፎቶ አልተመረጠም።" },
        { status: 400 }
      );
    }

    if (file.size > MAX_IMAGE_SIZE) {
      const maxMB = (MAX_IMAGE_SIZE / (1024 * 1024)).toFixed(0);
      return NextResponse.json(
        {
          error: `Photo too large. Max ${maxMB}MB allowed / የፎቶ መጠን ከ ${maxMB}MB ማለፍ የለበትም።`,
        },
        { status: 400 }
      );
    }

    const allowed = ALLOWED_IMAGE_TYPES as readonly string[];
    if (file.type && !allowed.includes(file.type)) {
      return NextResponse.json(
        {
          error: `Unsupported image type (${file.type}) / የማይደገፍ የፎቶ አይነት።`,
        },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const safeTag = String(session.customerId || "client").replace(
      /[^a-zA-Z0-9_-]/g,
      ""
    );
    const key = generateKey(`avatars/${safeTag}`, file.name);
    const contentType = file.type || "image/jpeg";

    const result = await uploadFile(buffer, key, contentType);

    return NextResponse.json({
      ok: true,
      key: result.key,
      url: result.url,
    });
  } catch (e: any) {
    console.error("❌ [CLIENT AVATAR UPLOAD] Error:", e);
    return NextResponse.json(
      {
        error: e?.message || "Failed to upload photo / ፎቶ መጫን አልተሳካም።",
      },
      { status: 500 }
    );
  }
}
