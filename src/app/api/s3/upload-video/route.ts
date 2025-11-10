import { NextRequest, NextResponse } from "next/server";
import { uploadToS3 } from "@/lib/s3";
import { spawn } from "child_process";
import { writeFile, unlink, mkdir } from "fs/promises";
import { existsSync } from "fs";
import path from "path";
import os from "os";

/**
 * 비디오 업로드 API - Fast Start 처리 후 S3 업로드
 * 서버에서 FFmpeg 처리 (Pre-signed URL 없이)
 */
export async function POST(request: NextRequest) {
  const tempDir = path.join(os.tmpdir(), "video-processing");
  let inputPath = "";
  let outputPath = "";

  try {
    // S3 설정 체크
    if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
      return NextResponse.json(
        { error: "S3 configuration is missing" },
        { status: 500 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json(
        { error: "No file provided" },
        { status: 400 }
      );
    }

    // 임시 디렉토리 생성
    if (!existsSync(tempDir)) {
      await mkdir(tempDir, { recursive: true });
    }

    // 고유 파일명 생성
    const timestamp = Date.now();
    const randomString = Math.random().toString(36).substring(2, 15);
    const extension = file.name.split(".").pop() || "mp4";
    const fileName = `${timestamp}-${randomString}`;

    inputPath = path.join(tempDir, `${fileName}-input.${extension}`);
    outputPath = path.join(tempDir, `${fileName}-output.mp4`);

    // 1. 임시 파일로 저장
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    await writeFile(inputPath, buffer);

    // 2. FFmpeg로 Fast Start 처리 (재인코딩 없이 메타데이터만 이동)
    await new Promise<void>((resolve, reject) => {
      const ffmpeg = spawn("ffmpeg", [
        "-i", inputPath,
        "-movflags", "faststart",
        "-c", "copy", // 코덱 복사 (재인코딩 없음)
        "-y", // 덮어쓰기
        outputPath
      ]);

      let stderr = "";

      ffmpeg.stderr.on("data", (data) => {
        stderr += data.toString();
        console.log("FFmpeg:", data.toString());
      });

      ffmpeg.on("close", (code) => {
        if (code === 0) {
          resolve();
        } else {
          reject(new Error(`FFmpeg failed with code ${code}: ${stderr}`));
        }
      });

      ffmpeg.on("error", (err) => {
        reject(new Error(`FFmpeg error: ${err.message}`));
      });
    });

    // 3. 처리된 파일을 File 객체로 변환
    const processedBuffer = await require("fs/promises").readFile(outputPath);
    const processedFile = new File(
      [processedBuffer],
      `${fileName}-optimized.mp4`,
      { type: "video/mp4" }
    );

    // 4. S3에 업로드
    const result = await uploadToS3(processedFile, "videos/optimized");

    // 5. 임시 파일 정리
    await unlink(inputPath).catch(() => {});
    await unlink(outputPath).catch(() => {});

    // 6. 응답
    return NextResponse.json({
      success: true,
      ...result,
      message: "Video uploaded with Fast Start optimization",
      optimized: true,
    });

  } catch (error) {
    // 임시 파일 정리
    if (inputPath) await unlink(inputPath).catch(() => {});
    if (outputPath) await unlink(outputPath).catch(() => {});

    console.error("Video upload error:", error);

    // FFmpeg가 설치되어 있지 않은 경우
    if (error instanceof Error && error.message.includes("FFmpeg")) {
      // FFmpeg 없이 일반 업로드로 폴백
      try {
        const formData = await request.formData();
        const file = formData.get("file") as File;
        if (file) {
          const result = await uploadToS3(file, "videos/original");
          return NextResponse.json({
            success: true,
            ...result,
            message: "Video uploaded without optimization (FFmpeg not available)",
            optimized: false,
          });
        }
      } catch (fallbackError) {
        console.error("Fallback upload failed:", fallbackError);
      }
    }

    return NextResponse.json(
      {
        error: "Failed to process video",
        details: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 }
    );
  }
}

/**
 * GET - FFmpeg 설치 상태 확인
 */
export async function GET() {
  try {
    const ffmpegInstalled = await checkFFmpegInstalled();

    return NextResponse.json({
      ffmpegAvailable: ffmpegInstalled,
      message: ffmpegInstalled
        ? "FFmpeg is installed - Fast Start optimization available"
        : "FFmpeg not found - Videos will be uploaded without optimization",
      optimization: ffmpegInstalled ? "fast-start" : "none"
    });
  } catch (error) {
    return NextResponse.json({
      ffmpegAvailable: false,
      message: "Unable to check FFmpeg status",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
}

/**
 * FFmpeg 설치 확인
 */
async function checkFFmpegInstalled(): Promise<boolean> {
  return new Promise((resolve) => {
    const ffmpeg = spawn("ffmpeg", ["-version"]);

    ffmpeg.on("close", (code) => {
      resolve(code === 0);
    });

    ffmpeg.on("error", () => {
      resolve(false);
    });
  });
}