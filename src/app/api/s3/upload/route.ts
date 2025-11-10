import { NextRequest, NextResponse } from "next/server";
import { uploadToS3, multipartUploadToS3 } from "@/lib/s3";

// 최대 파일 크기 설정 (10GB)
const MAX_FILE_SIZE = 10 * 1024 * 1024 * 1024;

export async function POST(request: NextRequest) {
  try {
    // 환경변수 체크
    if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY || !process.env.AWS_S3_BUCKET_NAME) {
      return NextResponse.json(
        { error: "S3 configuration is missing" },
        { status: 500 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file") as File;
    const folder = formData.get("folder") as string || "uploads";

    if (!file) {
      return NextResponse.json(
        { error: "No file provided" },
        { status: 400 }
      );
    }

    // 파일 크기 체크
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: `File size exceeds ${MAX_FILE_SIZE / 1024 / 1024 / 1024}GB limit` },
        { status: 400 }
      );
    }

    // 파일 타입에 따라 폴더 자동 설정
    let targetFolder = folder;
    if (file.type.startsWith("image/")) {
      targetFolder = "images";
    } else if (file.type.startsWith("video/")) {
      targetFolder = "videos";
    } else if (file.type === "application/json") {
      targetFolder = "templates";
    }

    // 100MB 이상은 멀티파트 업로드 사용
    const result = file.size >= 100 * 1024 * 1024
      ? await multipartUploadToS3(file, targetFolder)
      : await uploadToS3(file, targetFolder);

    // 성공 응답
    return NextResponse.json({
      success: true,
      ...result,
      message: "File uploaded successfully to S3",
    });

  } catch (error) {
    console.error("S3 upload error:", error);
    return NextResponse.json(
      {
        error: "Failed to upload file to S3",
        details: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 }
    );
  }
}

// GET 요청 - S3 설정 상태 확인
export async function GET() {
  const isConfigured = !!(
    process.env.AWS_ACCESS_KEY_ID &&
    process.env.AWS_SECRET_ACCESS_KEY &&
    process.env.AWS_S3_BUCKET_NAME &&
    process.env.AWS_REGION
  );

  return NextResponse.json({
    configured: isConfigured,
    region: process.env.AWS_REGION || "Not set",
    bucket: process.env.AWS_S3_BUCKET_NAME ? "Configured" : "Not set",
    message: isConfigured
      ? "S3 is properly configured"
      : "Please set AWS_REGION, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, and AWS_S3_BUCKET_NAME in your .env.local file"
  });
}