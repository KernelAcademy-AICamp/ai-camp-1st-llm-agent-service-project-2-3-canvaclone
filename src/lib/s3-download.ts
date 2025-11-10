/**
 * S3 파일 다운로드 유틸리티
 * Range 요청을 사용한 멀티파트 다운로드 지원
 */

interface DownloadOptions {
  onProgress?: (progress: number) => void;
  chunkSize?: number;
}

/**
 * S3에서 파일 다운로드 (멀티파트 지원)
 * @param key - S3 object key
 * @param options - 다운로드 옵션
 * @returns Blob 객체
 */
export async function downloadFromS3(
  key: string,
  options: DownloadOptions = {}
): Promise<Blob> {
  const { onProgress, chunkSize = 5 * 1024 * 1024 } = options; // 기본 5MB 청크

  try {
    // 먼저 파일 메타데이터 가져오기
    const headResponse = await fetch(`/api/s3/download?key=${encodeURIComponent(key)}`, {
      method: 'HEAD',
    });

    if (!headResponse.ok) {
      throw new Error('Failed to get file metadata');
    }

    const contentLength = parseInt(headResponse.headers.get('content-length') || '0');
    const contentType = headResponse.headers.get('content-type') || 'application/octet-stream';

    // 100MB 미만은 일반 다운로드
    if (contentLength < 100 * 1024 * 1024) {
      const response = await fetch(`/api/s3/download?key=${encodeURIComponent(key)}`);

      if (!response.ok) {
        throw new Error('Failed to download file');
      }

      const blob = await response.blob();

      if (onProgress) {
        onProgress(100);
      }

      return blob;
    }

    // 멀티파트 다운로드 (Range 요청)
    const chunks: Blob[] = [];
    const numChunks = Math.ceil(contentLength / chunkSize);
    let downloadedBytes = 0;

    for (let i = 0; i < numChunks; i++) {
      const start = i * chunkSize;
      const end = Math.min(start + chunkSize - 1, contentLength - 1);

      const response = await fetch(`/api/s3/download?key=${encodeURIComponent(key)}`, {
        headers: {
          'Range': `bytes=${start}-${end}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to download chunk ${i + 1}/${numChunks}`);
      }

      const chunk = await response.blob();
      chunks.push(chunk);

      downloadedBytes += chunk.size;
      const progress = Math.round((downloadedBytes / contentLength) * 100);

      if (onProgress) {
        onProgress(progress);
      }
    }

    // 모든 청크를 하나의 Blob으로 합치기
    return new Blob(chunks, { type: contentType });

  } catch (error) {
    console.error('Download error:', error);
    throw error;
  }
}

/**
 * 다운로드한 파일을 로컬에 저장
 * @param blob - 다운로드한 Blob
 * @param fileName - 저장할 파일명
 */
export function saveFile(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * S3 URL에서 다운로드 (프로그레스 지원)
 * @param url - S3 파일 URL
 * @param fileName - 저장할 파일명
 * @param onProgress - 프로그레스 콜백
 */
export async function downloadFromUrl(
  url: string,
  fileName: string,
  onProgress?: (progress: number) => void
) {
  try {
    // URL에서 key 추출 (S3 URL 형식: https://bucket.s3.region.amazonaws.com/key)
    const urlParts = new URL(url);
    const pathParts = urlParts.pathname.split('/');
    const key = pathParts.slice(1).join('/'); // 첫 번째 슬래시 제거

    const blob = await downloadFromS3(key, { onProgress });
    saveFile(blob, fileName);

  } catch (error) {
    console.error('Download from URL error:', error);
    throw error;
  }
}

/**
 * 비디오 스트리밍을 위한 URL 생성
 * Range 요청을 지원하는 URL 반환
 */
export function getStreamingUrl(key: string): string {
  return `/api/s3/download?key=${encodeURIComponent(key)}`;
}

export default {
  downloadFromS3,
  downloadFromUrl,
  saveFile,
  getStreamingUrl,
};