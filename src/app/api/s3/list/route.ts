import { NextRequest, NextResponse } from "next/server";
import { listS3Objects, getPresignedUrl } from "@/lib/s3";

export async function GET(request: NextRequest) {
  try {
    // URL 파라미터에서 폴더 경로 가져오기
    const searchParams = request.nextUrl.searchParams;
    const prefix = searchParams.get("prefix") || "images/";
    const maxKeys = parseInt(searchParams.get("maxKeys") || "50");

    // S3에서 파일 목록 조회
    const objects = await listS3Objects(prefix, maxKeys);

    // 각 파일에 대한 정보 및 URL 생성
    const files = await Promise.all(
      objects.map(async (obj: any) => {
        // Public URL 생성
        const publicUrl = `https://${process.env.AWS_S3_BUCKET_NAME}.s3.${process.env.AWS_REGION || "ap-northeast-2"}.amazonaws.com/${obj.Key}`;

        return {
          key: obj.Key,
          url: publicUrl,
          size: obj.Size,
          lastModified: obj.LastModified,
          fileName: obj.Key?.split("/").pop(),
        };
      })
    );

    return NextResponse.json({
      success: true,
      files,
      count: files.length,
      prefix,
    });

  } catch (error) {
    console.error("S3 list error:", error);
    return NextResponse.json(
      {
        error: "Failed to list files from S3",
        details: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 }
    );
  }
}