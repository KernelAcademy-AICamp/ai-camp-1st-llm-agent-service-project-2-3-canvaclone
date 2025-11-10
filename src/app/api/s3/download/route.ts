import { NextRequest, NextResponse } from "next/server";
import { GetObjectCommand, HeadObjectCommand } from "@aws-sdk/client-s3";
import { S3Client } from "@aws-sdk/client-s3";
import { Readable } from "stream";

// S3 클라이언트
const s3Client = new S3Client({
  region: process.env.AWS_REGION || "ap-northeast-2",
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || "",
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "",
  },
});

const BUCKET_NAME = process.env.AWS_S3_BUCKET_NAME || "";

/**
 * Range 요청을 지원하는 S3 다운로드 핸들러
 * 대용량 파일의 부분 다운로드 및 스트리밍 지원
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const key = searchParams.get("key");

    if (!key) {
      return NextResponse.json(
        { error: "S3 object key is required" },
        { status: 400 }
      );
    }

    // 파일 메타데이터 가져오기
    const headCommand = new HeadObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key,
    });

    const headResult = await s3Client.send(headCommand);
    const fileSize = headResult.ContentLength || 0;
    const contentType = headResult.ContentType || "application/octet-stream";

    // Range 헤더 파싱
    const range = request.headers.get("range");

    if (range) {
      // Range 요청 처리 (부분 다운로드)
      const parts = range.replace(/bytes=/, "").split("-");
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
      const chunkSize = end - start + 1;

      // S3에서 Range 데이터 가져오기
      const getCommand = new GetObjectCommand({
        Bucket: BUCKET_NAME,
        Key: key,
        Range: `bytes=${start}-${end}`,
      });

      const result = await s3Client.send(getCommand);

      if (!result.Body) {
        throw new Error("No data received from S3");
      }

      // Stream을 ArrayBuffer로 변환
      const stream = result.Body as Readable;
      const chunks: Uint8Array[] = [];

      for await (const chunk of stream) {
        chunks.push(chunk);
      }

      const buffer = Buffer.concat(chunks);

      // 206 Partial Content 응답
      return new NextResponse(buffer, {
        status: 206,
        headers: {
          "Content-Range": `bytes ${start}-${end}/${fileSize}`,
          "Accept-Ranges": "bytes",
          "Content-Length": chunkSize.toString(),
          "Content-Type": contentType,
          "Cache-Control": "public, max-age=3600",
        },
      });
    } else {
      // 전체 파일 다운로드
      const getCommand = new GetObjectCommand({
        Bucket: BUCKET_NAME,
        Key: key,
      });

      const result = await s3Client.send(getCommand);

      if (!result.Body) {
        throw new Error("No data received from S3");
      }

      // Stream을 ArrayBuffer로 변환
      const stream = result.Body as Readable;
      const chunks: Uint8Array[] = [];

      for await (const chunk of stream) {
        chunks.push(chunk);
      }

      const buffer = Buffer.concat(chunks);

      // 200 OK 응답
      return new NextResponse(buffer, {
        status: 200,
        headers: {
          "Content-Length": fileSize.toString(),
          "Content-Type": contentType,
          "Accept-Ranges": "bytes",
          "Cache-Control": "public, max-age=3600",
          "Content-Disposition": `attachment; filename="${key.split("/").pop()}"`,
        },
      });
    }
  } catch (error) {
    console.error("S3 download error:", error);
    return NextResponse.json(
      {
        error: "Failed to download file from S3",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

/**
 * HEAD 요청 - 파일 메타데이터만 반환
 */
export async function HEAD(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const key = searchParams.get("key");

    if (!key) {
      return NextResponse.json(
        { error: "S3 object key is required" },
        { status: 400 }
      );
    }

    const command = new HeadObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key,
    });

    const result = await s3Client.send(command);

    return new NextResponse(null, {
      status: 200,
      headers: {
        "Content-Length": (result.ContentLength || 0).toString(),
        "Content-Type": result.ContentType || "application/octet-stream",
        "Accept-Ranges": "bytes",
        "Last-Modified": result.LastModified?.toUTCString() || "",
        "ETag": result.ETag || "",
      },
    });
  } catch (error) {
    console.error("S3 HEAD error:", error);
    return NextResponse.json(
      { error: "File not found" },
      { status: 404 }
    );
  }
}