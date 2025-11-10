import { NextRequest, NextResponse } from "next/server";
import { deleteFromS3 } from "@/lib/s3";
import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";

const TEMPLATES_FOLDER = "templates";
const THUMBNAILS_FOLDER = "templates/thumbnails";

const s3Client = new S3Client({
  region: process.env.AWS_REGION || "us-east-1",
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || "",
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "",
  },
});

const BUCKET_NAME = process.env.AWS_S3_BUCKET_NAME || "";

/**
 * GET /api/templates/[id]
 * 특정 템플릿 다운로드
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // TODO: Add authentication when auth is configured

    const { id } = await params;
    const key = `${TEMPLATES_FOLDER}/${id}.json`;

    // S3에서 템플릿 가져오기
    const command = new GetObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key,
    });

    const response = await s3Client.send(command);

    if (!response.Body) {
      return NextResponse.json(
        { error: "Template not found" },
        { status: 404 }
      );
    }

    // Stream을 Buffer로 변환
    const bodyContents = await response.Body.transformToByteArray();
    const templateData = JSON.parse(new TextDecoder().decode(bodyContents));

    return NextResponse.json({
      success: true,
      template: templateData,
      metadata: response.Metadata || {},
    });
  } catch (error: any) {
    console.error("Failed to get template:", error);

    if (error.name === "NoSuchKey") {
      return NextResponse.json(
        { error: "Template not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { error: "Failed to get template", details: error.message },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/templates/[id]
 * 템플릿 삭제 (썸네일 포함)
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // TODO: Add authentication when auth is configured

    const { id } = await params;
    const templateKey = `${TEMPLATES_FOLDER}/${id}.json`;
    const thumbnailKey = `${THUMBNAILS_FOLDER}/${id}.png`;

    // 메타데이터 확인하여 기본 템플릿인지 체크
    try {
      const command = new GetObjectCommand({
        Bucket: BUCKET_NAME,
        Key: templateKey,
      });
      const response = await s3Client.send(command);

      if (response.Metadata?.isDefault === "true") {
        return NextResponse.json(
          { error: "Cannot delete default templates" },
          { status: 403 }
        );
      }
    } catch (error: any) {
      if (error.name !== "NoSuchKey") {
        throw error;
      }
    }

    // 템플릿 파일 삭제
    try {
      await deleteFromS3(templateKey);
    } catch (error) {
      console.warn("Template file not found, continuing with thumbnail deletion");
    }

    // 썸네일 삭제 (있는 경우)
    try {
      await deleteFromS3(thumbnailKey);
    } catch (error) {
      console.warn("Thumbnail not found, continuing");
    }

    return NextResponse.json({
      success: true,
      message: "Template deleted successfully",
    });
  } catch (error: any) {
    console.error("Failed to delete template:", error);
    return NextResponse.json(
      { error: "Failed to delete template", details: error.message },
      { status: 500 }
    );
  }
}
