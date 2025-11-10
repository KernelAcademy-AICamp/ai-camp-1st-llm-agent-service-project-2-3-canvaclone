import { FFmpeg } from "@ffmpeg/ffmpeg";
import { fetchFile, toBlobURL } from "@ffmpeg/util";

/**
 * 클라이언트 사이드 비디오 처리
 * FFmpeg.wasm을 사용한 Fast Start 변환 + Pre-signed URL 업로드
 */

interface ProcessingCallbacks {
  onProgress?: (progress: number) => void;
  onFFmpegLoad?: () => void;
  onProcessingStart?: () => void;
  onUploadStart?: () => void;
  onComplete?: (url: string) => void;
  onError?: (error: Error) => void;
}

export class ClientVideoProcessor {
  private ffmpeg: FFmpeg | null = null;
  private isLoading = false;
  private abortController: AbortController | null = null;
  private cleanup: (() => void)[] = [];

  constructor() {
    // 페이지 언로드시 정리
    if (typeof window !== "undefined") {
      window.addEventListener("beforeunload", () => this.destroy());
    }
  }

  /**
   * FFmpeg 초기화
   */
  private async initFFmpeg(onProgress?: (progress: number) => void): Promise<FFmpeg> {
    if (this.ffmpeg) return this.ffmpeg;

    this.isLoading = true;
    const ffmpeg = new FFmpeg();

    // FFmpeg 로드 진행률
    ffmpeg.on("progress", ({ progress }) => {
      if (onProgress) onProgress(progress);
    });

    // FFmpeg.wasm 로드
    const baseURL = "https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd";
    await ffmpeg.load({
      coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, "text/javascript"),
      wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, "application/wasm"),
    });

    this.ffmpeg = ffmpeg;
    this.isLoading = false;
    return ffmpeg;
  }

  /**
   * 비디오 처리 및 업로드 (취소 가능)
   */
  async processAndUpload(
    file: File,
    callbacks: ProcessingCallbacks = {}
  ): Promise<string | null> {
    const {
      onProgress,
      onFFmpegLoad,
      onProcessingStart,
      onUploadStart,
      onComplete,
      onError,
    } = callbacks;

    // 취소 컨트롤러 생성
    this.abortController = new AbortController();

    try {
      // 1. FFmpeg 초기화
      if (onFFmpegLoad) onFFmpegLoad();
      const ffmpeg = await this.initFFmpeg(onProgress);

      // 취소 체크
      if (this.abortController.signal.aborted) {
        throw new Error("Processing cancelled");
      }

      // 2. 파일을 FFmpeg 파일시스템에 쓰기
      if (onProcessingStart) onProcessingStart();
      const inputName = "input.mp4";
      const outputName = "output.mp4";

      await ffmpeg.writeFile(inputName, await fetchFile(file));

      // 취소 체크
      if (this.abortController.signal.aborted) {
        await this.cleanupFFmpegFiles(ffmpeg, [inputName, outputName]);
        throw new Error("Processing cancelled");
      }

      // 3. Fast Start 변환 실행
      await ffmpeg.exec([
        "-i", inputName,
        "-movflags", "faststart",
        "-c", "copy", // 재인코딩 없음
        outputName,
      ]);

      // 진행률 업데이트
      if (onProgress) onProgress(50);

      // 취소 체크
      if (this.abortController.signal.aborted) {
        await this.cleanupFFmpegFiles(ffmpeg, [inputName, outputName]);
        throw new Error("Processing cancelled");
      }

      // 4. 처리된 파일 읽기
      const data = await ffmpeg.readFile(outputName);
      const blob = new Blob([new Uint8Array(data as Uint8Array)], { type: "video/mp4" });

      // 5. Pre-signed URL 요청
      const presignedResponse = await fetch("/api/s3/presigned-upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileName: file.name,
          fileType: "video/mp4",
          folder: "videos/optimized",
        }),
        signal: this.abortController.signal,
      });

      if (!presignedResponse.ok) {
        throw new Error("Failed to get pre-signed URL");
      }

      const { presignedUrl, publicUrl } = await presignedResponse.json();

      // 6. S3에 직접 업로드
      if (onUploadStart) onUploadStart();

      const uploadResponse = await fetch(presignedUrl, {
        method: "PUT",
        body: blob,
        headers: {
          "Content-Type": "video/mp4",
        },
        signal: this.abortController.signal,
      });

      if (!uploadResponse.ok) {
        throw new Error("Failed to upload to S3");
      }

      // 7. 메모리 정리
      await this.cleanupFFmpegFiles(ffmpeg, [inputName, outputName]);

      // 진행률 완료
      if (onProgress) onProgress(100);
      if (onComplete) onComplete(publicUrl);

      return publicUrl;

    } catch (error) {
      // 에러 처리
      const err = error instanceof Error ? error : new Error("Unknown error");

      if (err.message.includes("cancelled")) {
        console.log("Processing cancelled by user");
      } else {
        console.error("Processing error:", error);
      }

      if (onError) onError(err);
      return null;

    } finally {
      // AbortController 정리
      this.abortController = null;
    }
  }

  /**
   * 처리 취소
   */
  cancel() {
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
  }

  /**
   * FFmpeg 파일시스템 정리
   */
  private async cleanupFFmpegFiles(ffmpeg: FFmpeg, files: string[]) {
    for (const file of files) {
      try {
        await ffmpeg.deleteFile(file);
      } catch (error) {
        // 파일이 없을 수 있음
      }
    }
  }

  /**
   * 완전한 메모리 정리
   */
  async destroy() {
    // 진행중인 작업 취소
    this.cancel();

    // FFmpeg 인스턴스 정리
    if (this.ffmpeg) {
      this.ffmpeg.terminate();
      this.ffmpeg = null;
    }

    // 모든 정리 함수 실행
    this.cleanup.forEach(fn => fn());
    this.cleanup = [];
  }
}

// 싱글톤 인스턴스
let processorInstance: ClientVideoProcessor | null = null;

export function getVideoProcessor(): ClientVideoProcessor {
  if (!processorInstance) {
    processorInstance = new ClientVideoProcessor();
  }
  return processorInstance;
}

// 페이지 언로드시 자동 정리
if (typeof window !== "undefined") {
  window.addEventListener("unload", () => {
    if (processorInstance) {
      processorInstance.destroy();
      processorInstance = null;
    }
  });
}