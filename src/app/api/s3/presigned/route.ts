import { NextRequest, NextResponse } from "next/server";
import { getPresignedUrl } from "@/lib/s3";

export async function POST(request: NextRequest) {
  try {
    const { key, expiresIn = 3600 } = await request.json();

    if (!key) {
      return NextResponse.json(
        { error: "S3 object key is required" },
        { status: 400 }
      );
    }

    // Pre-signed URL 생성
    const url = await getPresignedUrl(key, expiresIn);

    return NextResponse.json({
      success: true,
      url,
      expiresIn,
      message: `URL will expire in ${expiresIn} seconds`,
    });

  } catch (error) {
    console.error("Pre-signed URL error:", error);
    return NextResponse.json(
      {
        error: "Failed to generate pre-signed URL",
        details: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 }
    );
  }
}