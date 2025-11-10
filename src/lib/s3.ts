import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  ListObjectsV2Command,
  CreateMultipartUploadCommand,
  UploadPartCommand,
  CompleteMultipartUploadCommand,
  AbortMultipartUploadCommand,
  CompletedPart,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

// S3 클라이언트 설정
const s3Client = new S3Client({
  region: process.env.AWS_REGION || "ap-northeast-2",
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || "",
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "",
  },
});

const BUCKET_NAME = process.env.AWS_S3_BUCKET_NAME || "";

export interface UploadResult {
  key: string;
  url: string;
  fileName: string;
  originalName: string;
  size: number;
  type: string;
}

/**
 * S3에 파일 업로드
 * @param file - 업로드할 파일
 * @param folder - S3 버킷 내 폴더 경로 (예: "images", "templates", "videos")
 * @returns 업로드 결과
 */
export async function uploadToS3(
  file: File,
  folder: string = "uploads"
): Promise<UploadResult> {
  try {
    // 파일명 생성 (timestamp + random + original extension)
    const timestamp = Date.now();
    const randomString = Math.random().toString(36).substring(2, 15);
    const extension = file.name.split(".").pop();
    const fileName = `${timestamp}-${randomString}.${extension}`;
    const key = `${folder}/${fileName}`;

    // ArrayBuffer를 Buffer로 변환
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // S3 업로드 명령
    const uploadCommand = new PutObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key,
      Body: buffer,
      ContentType: file.type,
      // 메타데이터 추가
      Metadata: {
        originalName: file.name,
        uploadedAt: new Date().toISOString(),
      },
    });

    // 업로드 실행
    await s3Client.send(uploadCommand);

    // Public URL 생성 (버킷이 public이라고 가정)
    const url = `https://${BUCKET_NAME}.s3.${process.env.AWS_REGION || "ap-northeast-2"}.amazonaws.com/${key}`;

    return {
      key,
      url,
      fileName,
      originalName: file.name,
      size: file.size,
      type: file.type,
    };
  } catch (error) {
    console.error("S3 upload error:", error);
    throw new Error(`Failed to upload file to S3: ${error}`);
  }
}

/**
 * S3에서 Pre-signed URL 생성 (private 버킷용)
 * @param key - S3 object key
 * @param expiresIn - URL 유효 시간 (초)
 * @returns Pre-signed URL
 */
export async function getPresignedUrl(
  key: string,
  expiresIn: number = 3600
): Promise<string> {
  try {
    const command = new GetObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key,
    });

    const url = await getSignedUrl(s3Client, command, { expiresIn });
    return url;
  } catch (error) {
    console.error("Failed to generate presigned URL:", error);
    throw new Error(`Failed to generate presigned URL: ${error}`);
  }
}

/**
 * S3에서 파일 삭제
 * @param key - S3 object key
 */
export async function deleteFromS3(key: string): Promise<void> {
  try {
    const command = new DeleteObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key,
    });

    await s3Client.send(command);
  } catch (error) {
    console.error("Failed to delete from S3:", error);
    throw new Error(`Failed to delete file from S3: ${error}`);
  }
}

/**
 * S3 버킷의 파일 목록 조회
 * @param prefix - 폴더 경로
 * @param maxKeys - 최대 결과 수
 */
export async function listS3Objects(
  prefix: string = "",
  maxKeys: number = 100
): Promise<any[]> {
  try {
    const command = new ListObjectsV2Command({
      Bucket: BUCKET_NAME,
      Prefix: prefix,
      MaxKeys: maxKeys,
    });

    const response = await s3Client.send(command);
    return response.Contents || [];
  } catch (error) {
    console.error("Failed to list S3 objects:", error);
    throw new Error(`Failed to list files from S3: ${error}`);
  }
}

/**
 * 멀티파트 업로드 지원 (대용량 파일용)
 * 100MB 이상의 파일에 자동 적용, 최대 10GB 지원
 */
export async function multipartUploadToS3(
  file: File,
  folder: string = "uploads",
  onProgress?: (progress: number) => void
): Promise<UploadResult> {
  const CHUNK_SIZE = 10 * 1024 * 1024; // 10MB chunks (S3 minimum is 5MB)
  const chunks = Math.ceil(file.size / CHUNK_SIZE);

  // 파일명 생성
  const timestamp = Date.now();
  const randomString = Math.random().toString(36).substring(2, 15);
  const extension = file.name.split(".").pop();
  const fileName = `${timestamp}-${randomString}.${extension}`;
  const key = `${folder}/${fileName}`;

  try {
    // 100MB 미만은 일반 업로드 사용
    if (file.size < 100 * 1024 * 1024) {
      return uploadToS3(file, folder);
    }

    // 1. 멀티파트 업로드 시작
    const createCommand = new CreateMultipartUploadCommand({
      Bucket: BUCKET_NAME,
      Key: key,
      ContentType: file.type,
      Metadata: {
        originalName: file.name,
        uploadedAt: new Date().toISOString(),
      },
    });

    const { UploadId } = await s3Client.send(createCommand);
    if (!UploadId) throw new Error("Failed to create multipart upload");

    // 2. 파트별로 업로드
    const parts: CompletedPart[] = [];
    let uploadedBytes = 0;

    for (let i = 0; i < chunks; i++) {
      const start = i * CHUNK_SIZE;
      const end = Math.min(start + CHUNK_SIZE, file.size);
      const chunk = file.slice(start, end);

      const arrayBuffer = await chunk.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      const uploadPartCommand = new UploadPartCommand({
        Bucket: BUCKET_NAME,
        Key: key,
        PartNumber: i + 1,
        UploadId,
        Body: buffer,
      });

      try {
        const { ETag } = await s3Client.send(uploadPartCommand);

        parts.push({
          ETag,
          PartNumber: i + 1,
        });

        uploadedBytes += (end - start);
        const progress = Math.round((uploadedBytes / file.size) * 100);

        if (onProgress) {
          onProgress(progress);
        }
      } catch (partError) {
        // 파트 업로드 실패시 멀티파트 업로드 취소
        await s3Client.send(new AbortMultipartUploadCommand({
          Bucket: BUCKET_NAME,
          Key: key,
          UploadId,
        }));
        throw partError;
      }
    }

    // 3. 멀티파트 업로드 완료
    const completeCommand = new CompleteMultipartUploadCommand({
      Bucket: BUCKET_NAME,
      Key: key,
      UploadId,
      MultipartUpload: {
        Parts: parts,
      },
    });

    await s3Client.send(completeCommand);

    // Public URL 생성
    const url = `https://${BUCKET_NAME}.s3.${process.env.AWS_REGION || "ap-northeast-2"}.amazonaws.com/${key}`;

    return {
      key,
      url,
      fileName,
      originalName: file.name,
      size: file.size,
      type: file.type,
    };
  } catch (error) {
    console.error("Multipart upload error:", error);
    throw new Error(`Failed to upload large file: ${error}`);
  }
}

export default {
  uploadToS3,
  multipartUploadToS3,
  getPresignedUrl,
  deleteFromS3,
  listS3Objects,
};