import { NextRequest, NextResponse } from "next/server";
import { listS3Objects, uploadToS3, getPresignedUrl } from "@/lib/s3";

const TEMPLATES_FOLDER = "templates";
const THUMBNAILS_FOLDER = "templates/thumbnails";

/**
 * GET /api/templates
 * S3에서 모든 템플릿 조회
 */
export async function GET(request: NextRequest) {
  try {
    // TODO: Add authentication when auth is configured

    // Check if S3 is configured
    const isS3Configured = process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY && process.env.AWS_S3_BUCKET_NAME;

    if (!isS3Configured) {
      console.log("⚠️ S3 not configured, returning empty templates list");
      return NextResponse.json({
        templates: [],
        count: 0,
      });
    }

    // S3에서 템플릿 목록 조회
    const templates = await listS3Objects(TEMPLATES_FOLDER, 100);

    // 썸네일이 아닌 템플릿 파일만 필터링
    const templateFiles = templates.filter(
      (obj: any) =>
        obj.Key.endsWith('.json') &&
        !obj.Key.includes('/thumbnails/')
    );

    // 각 템플릿의 메타데이터 파싱
    const templatesWithMetadata = await Promise.all(
      templateFiles.map(async (obj: any) => {
        const id = obj.Key.replace(`${TEMPLATES_FOLDER}/`, '').replace('.json', '');
        const thumbnailKey = `${THUMBNAILS_FOLDER}/${id}.png`;

        // Thumbnail pre-signed URL 생성 (7일간 유효)
        let thumbnailUrl = '';
        try {
          thumbnailUrl = await getPresignedUrl(thumbnailKey, 7 * 24 * 60 * 60); // 7 days
        } catch (error) {
          console.warn(`Failed to generate thumbnail URL for ${id}:`, error);
        }

        return {
          id,
          key: obj.Key,
          thumbnailUrl,
          size: obj.Size,
          lastModified: obj.LastModified,
          metadata: obj.Metadata || {},
        };
      })
    );

    return NextResponse.json({
      templates: templatesWithMetadata,
      count: templatesWithMetadata.length,
    });
  } catch (error: any) {
    console.error("Failed to list templates:", error);
    return NextResponse.json(
      { error: "Failed to list templates", details: error.message },
      { status: 500 }
    );
  }
}

/**
 * POST /api/templates
 * 새 템플릿을 S3에 업로드 (썸네일 포함)
 */
export async function POST(request: NextRequest) {
  try {
    // TODO: Add authentication when auth is configured

    const formData = await request.formData();
    const templateFile = formData.get("template") as File;
    const thumbnailFile = formData.get("thumbnail") as File;
    const name = formData.get("name") as string;
    const width = formData.get("width") as string;
    const height = formData.get("height") as string;

    if (!templateFile) {
      return NextResponse.json(
        { error: "Template file is required" },
        { status: 400 }
      );
    }

    // 고유 ID 생성
    const id = `${Date.now()}-${Math.random().toString(36).substring(7)}`;

    // 템플릿 JSON 업로드
    const templateResult = await uploadToS3(templateFile, TEMPLATES_FOLDER);

    // 썸네일 업로드 (있는 경우)
    let thumbnailResult = null;
    if (thumbnailFile) {
      thumbnailResult = await uploadToS3(thumbnailFile, THUMBNAILS_FOLDER);
    }

    // S3 객체 메타데이터 업데이트
    const metadata = {
      name: name || "Untitled Template",
      width: width || "800",
      height: height || "600",
      createdAt: new Date().toISOString(),
      createdBy: "user", // TODO: Add user ID when auth is configured
      isDefault: "false",
    };

    return NextResponse.json({
      success: true,
      template: {
        id,
        key: templateResult.key,
        url: templateResult.url,
        thumbnailUrl: thumbnailResult?.url || null,
        metadata,
      },
    });
  } catch (error: any) {
    console.error("Failed to upload template:", error);
    return NextResponse.json(
      { error: "Failed to upload template", details: error.message },
      { status: 500 }
    );
  }
}
