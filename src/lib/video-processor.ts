import { uploadToS3, multipartUploadToS3 } from "./s3";

/**
 * 비디오 처리 유틸리티
 * MP4 Fast Start 및 HLS 변환 지원
 */

export interface VideoProcessingOptions {
  fastStart?: boolean;
  generateHLS?: boolean;
  generateThumbnail?: boolean;
}

/**
 * 비디오 업로드 및 처리
 * Fast Start 최적화를 위한 처리
 */
export async function uploadVideoWithProcessing(
  file: File,
  options: VideoProcessingOptions = { fastStart: true },
  onProgress?: (progress: number) => void
): Promise<{
  originalUrl: string;
  streamingUrl?: string;
  thumbnailUrl?: string;
}> {
  try {
    // 1. 원본 비디오를 S3에 업로드
    const result = await multipartUploadToS3(file, "videos/original", onProgress);

    // 2. Fast Start 처리를 위한 Lambda 트리거 (AWS Lambda 필요)
    // 실제 구현시 Lambda 함수가 필요합니다
    if (options.fastStart) {
      // Lambda가 자동으로 처리하도록 S3 이벤트 트리거 설정 필요
      // 처리된 파일은 videos/optimized/ 폴더에 저장
    }

    return {
      originalUrl: result.url,
      streamingUrl: result.url, // Fast Start 처리 후 URL
      thumbnailUrl: undefined, // 썸네일 생성시
    };
  } catch (error) {
    console.error("Video upload error:", error);
    throw error;
  }
}

/**
 * 비디오 스트리밍 URL 생성
 * Range 요청을 지원하는 URL 반환
 */
export function getVideoStreamingUrl(key: string): string {
  // CloudFront를 사용하는 경우
  if (process.env.NEXT_PUBLIC_CLOUDFRONT_URL) {
    return `${process.env.NEXT_PUBLIC_CLOUDFRONT_URL}/${key}`;
  }

  // S3 직접 스트리밍 (Fast Start MP4 필요)
  return `https://${process.env.AWS_S3_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`;
}

/**
 * HLS 스트리밍 URL 생성
 * m3u8 매니페스트 파일 URL 반환
 */
export function getHLSStreamingUrl(key: string): string {
  // HLS 변환된 파일의 m3u8 URL
  const hlsKey = key.replace('/original/', '/hls/').replace('.mp4', '.m3u8');
  return getVideoStreamingUrl(hlsKey);
}

/**
 * 비디오 메타데이터 추출
 */
export async function getVideoMetadata(file: File): Promise<{
  duration: number;
  width: number;
  height: number;
  codec: string;
}> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.preload = 'metadata';

    video.onloadedmetadata = () => {
      resolve({
        duration: video.duration,
        width: video.videoWidth,
        height: video.videoHeight,
        codec: 'unknown', // 브라우저에서는 코덱 정보 얻기 어려움
      });
      URL.revokeObjectURL(video.src);
    };

    video.onerror = () => {
      reject(new Error('Failed to load video metadata'));
      URL.revokeObjectURL(video.src);
    };

    video.src = URL.createObjectURL(file);
  });
}

/**
 * 비디오 썸네일 생성
 */
export async function generateVideoThumbnail(
  file: File,
  timeSeconds: number = 1
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      reject(new Error('Canvas context not available'));
      return;
    }

    video.onloadedmetadata = () => {
      video.currentTime = Math.min(timeSeconds, video.duration);
    };

    video.onseeked = () => {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      canvas.toBlob((blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('Failed to generate thumbnail'));
        }
        URL.revokeObjectURL(video.src);
      }, 'image/jpeg', 0.8);
    };

    video.onerror = () => {
      reject(new Error('Failed to load video'));
      URL.revokeObjectURL(video.src);
    };

    video.src = URL.createObjectURL(file);
  });
}

export default {
  uploadVideoWithProcessing,
  getVideoStreamingUrl,
  getHLSStreamingUrl,
  getVideoMetadata,
  generateVideoThumbnail,
};