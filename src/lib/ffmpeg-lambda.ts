/**
 * Lambda에서 FFmpeg를 사용한 비디오 처리
 * MediaConvert 대신 저렴한 대안
 */

/**
 * Lambda 함수 코드 (별도 배포 필요)
 * 이 코드는 AWS Lambda에 배포되어야 합니다
 */
export const lambdaFunctionCode = `
const AWS = require('aws-sdk');
const s3 = new AWS.S3();
const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');

exports.handler = async (event) => {
  // S3 이벤트에서 파일 정보 추출
  const bucket = event.Records[0].s3.bucket.name;
  const key = decodeURIComponent(event.Records[0].s3.object.key.replace(/\\+/g, ' '));

  const inputFile = path.join('/tmp', 'input.mp4');
  const outputFile = path.join('/tmp', 'output.mp4');

  try {
    // 1. S3에서 파일 다운로드
    const params = { Bucket: bucket, Key: key };
    const data = await s3.getObject(params).promise();
    fs.writeFileSync(inputFile, data.Body);

    // 2. FFmpeg로 Fast Start 처리 (매우 빠름, 재인코딩 없음)
    await new Promise((resolve, reject) => {
      exec(\`ffmpeg -i \${inputFile} -movflags faststart -c copy \${outputFile}\`,
        (error, stdout, stderr) => {
          if (error) reject(error);
          else resolve(stdout);
        }
      );
    });

    // 3. 처리된 파일을 S3에 업로드
    const outputKey = key.replace('/original/', '/optimized/');
    const outputData = fs.readFileSync(outputFile);

    await s3.putObject({
      Bucket: bucket,
      Key: outputKey,
      Body: outputData,
      ContentType: 'video/mp4',
      Metadata: {
        'optimized': 'true',
        'faststart': 'true'
      }
    }).promise();

    // 4. 임시 파일 정리
    fs.unlinkSync(inputFile);
    fs.unlinkSync(outputFile);

    return {
      statusCode: 200,
      body: JSON.stringify({
        message: 'Video processed successfully',
        outputKey: outputKey
      })
    };

  } catch (error) {
    console.error('Error:', error);
    throw error;
  }
};
`;

/**
 * Lambda Layer 생성 스크립트
 * FFmpeg 바이너리를 Lambda Layer로 패키징
 */
export const createLambdaLayer = `
#!/bin/bash

# FFmpeg static binary 다운로드
wget https://johnvansickle.com/ffmpeg/releases/ffmpeg-release-amd64-static.tar.xz
tar -xf ffmpeg-release-amd64-static.tar.xz

# Lambda Layer 구조 생성
mkdir -p layer/bin
cp ffmpeg-*/ffmpeg layer/bin/
chmod +x layer/bin/ffmpeg

# Layer 압축
cd layer
zip -r ../ffmpeg-layer.zip .

echo "Upload ffmpeg-layer.zip to AWS Lambda Layers"
`;

/**
 * 클라이언트에서 Lambda 호출
 */
export async function triggerVideoProcessing(
  bucketName: string,
  objectKey: string
): Promise<{ optimizedUrl: string }> {
  // Lambda 함수 직접 호출 또는 S3 이벤트 트리거 사용
  // S3 이벤트 트리거가 설정되어 있다면 자동으로 처리됨

  const optimizedKey = objectKey.replace('/original/', '/optimized/');
  const optimizedUrl = `https://${bucketName}.s3.amazonaws.com/${optimizedKey}`;

  // Lambda 처리 완료 대기 (폴링 또는 웹소켓)
  await waitForProcessing(bucketName, optimizedKey);

  return { optimizedUrl };
}

/**
 * 처리 완료 대기
 */
async function waitForProcessing(
  bucketName: string,
  key: string,
  maxAttempts = 30
): Promise<void> {
  for (let i = 0; i < maxAttempts; i++) {
    try {
      const response = await fetch(`/api/s3/check?bucket=${bucketName}&key=${key}`);
      if (response.ok) {
        return; // 파일이 존재하면 처리 완료
      }
    } catch (error) {
      // 계속 대기
    }

    // 2초 대기
    await new Promise(resolve => setTimeout(resolve, 2000));
  }

  throw new Error('Video processing timeout');
}

/**
 * 비용 계산기
 */
export function calculateCost(
  videoMinutes: number,
  method: 'mediaconvert' | 'lambda' | 'ec2'
): number {
  switch (method) {
    case 'mediaconvert':
      return videoMinutes * 0.024; // $0.024/분

    case 'lambda':
      // Lambda 실행 시간 (대략 비디오 길이의 10%)
      const lambdaSeconds = videoMinutes * 60 * 0.1;
      // 1GB 메모리 기준: $0.0000166667/초
      return lambdaSeconds * 0.0000166667;

    case 'ec2':
      // t3.medium 스팟 인스턴스: $0.05/시간
      const ec2Hours = videoMinutes / 60;
      return ec2Hours * 0.05;

    default:
      return 0;
  }
}

// 예시: 10분 비디오
// MediaConvert: $0.24
// Lambda: $0.01
// EC2 Spot: $0.008

export default {
  triggerVideoProcessing,
  calculateCost,
  lambdaFunctionCode,
  createLambdaLayer
};