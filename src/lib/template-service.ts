/**
 * S3 기반 템플릿 관리 서비스
 * localStorage에서 S3로 마이그레이션
 */

export interface Template {
  id: string;
  name: string;
  width: number;
  height: number;
  thumbnailUrl?: string;
  json: any; // Fabric.js JSON or Univer IWorkbookData
  createdAt: string;
  isDefault?: boolean;
}

export interface TemplateMetadata {
  id: string;
  key: string;
  thumbnailUrl?: string;
  size: number;
  lastModified: string;
  metadata: Record<string, string>;
}

/**
 * S3에서 모든 템플릿 조회
 */
export async function getTemplates(): Promise<TemplateMetadata[]> {
  try {
    const response = await fetch("/api/templates");
    if (!response.ok) {
      throw new Error("Failed to fetch templates");
    }
    const data = await response.json();
    return data.templates || [];
  } catch (error) {
    console.error("Error fetching templates:", error);
    return [];
  }
}

/**
 * 특정 템플릿 조회
 */
export async function getTemplate(id: string): Promise<Template | null> {
  try {
    const response = await fetch(`/api/templates/${id}`);
    if (!response.ok) {
      throw new Error("Failed to fetch template");
    }
    const data = await response.json();
    return data.template;
  } catch (error) {
    console.error(`Error fetching template ${id}:`, error);
    return null;
  }
}

/**
 * 새 템플릿 생성 (S3 업로드)
 */
export async function createTemplate(
  template: Omit<Template, "id" | "createdAt">,
  thumbnailDataUrl?: string
): Promise<{ success: boolean; id?: string; error?: string }> {
  try {
    const formData = new FormData();

    // 템플릿 JSON을 Blob으로 변환
    const templateBlob = new Blob([JSON.stringify(template.json)], {
      type: "application/json",
    });
    formData.append("template", templateBlob, "template.json");

    // 썸네일이 있으면 추가
    if (thumbnailDataUrl) {
      const thumbnailBlob = await dataUrlToBlob(thumbnailDataUrl);
      formData.append("thumbnail", thumbnailBlob, "thumbnail.png");
    }

    // 메타데이터 추가
    formData.append("name", template.name);
    formData.append("width", template.width.toString());
    formData.append("height", template.height.toString());

    const response = await fetch("/api/templates", {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || "Failed to create template");
    }

    const data = await response.json();
    return { success: true, id: data.template.id };
  } catch (error: any) {
    console.error("Error creating template:", error);
    return { success: false, error: error.message };
  }
}

/**
 * 템플릿 삭제
 */
export async function deleteTemplate(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    const response = await fetch(`/api/templates/${id}`, {
      method: "DELETE",
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || "Failed to delete template");
    }

    return { success: true };
  } catch (error: any) {
    console.error(`Error deleting template ${id}:`, error);
    return { success: false, error: error.message };
  }
}

/**
 * Data URL을 Blob으로 변환
 */
async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const response = await fetch(dataUrl);
  return response.blob();
}

/**
 * localStorage에서 S3로 템플릿 마이그레이션
 * (한 번만 실행, 이후 localStorage 정리)
 */
export async function migrateLocalStorageTemplates(): Promise<{
  migrated: number;
  failed: number;
}> {
  let migrated = 0;
  let failed = 0;

  try {
    // localStorage에서 템플릿 가져오기
    const localTemplatesJson = localStorage.getItem("canva-templates");
    if (!localTemplatesJson) {
      return { migrated: 0, failed: 0 };
    }

    const localTemplates: Template[] = JSON.parse(localTemplatesJson);

    // 각 템플릿을 S3에 업로드
    for (const template of localTemplates) {
      try {
        // 기본 템플릿은 마이그레이션하지 않음 (이미 S3에 있어야 함)
        if (template.isDefault) {
          continue;
        }

        await createTemplate(
          {
            name: template.name,
            width: template.width,
            height: template.height,
            json: template.json,
          },
          template.thumbnailUrl
        );

        migrated++;
      } catch (error) {
        console.error(`Failed to migrate template ${template.id}:`, error);
        failed++;
      }
    }

    // 마이그레이션 완료 후 localStorage 정리
    if (migrated > 0) {
      localStorage.setItem("canva-templates-migrated", "true");
      localStorage.setItem(
        "canva-templates-migration-date",
        new Date().toISOString()
      );
    }

    return { migrated, failed };
  } catch (error) {
    console.error("Migration failed:", error);
    return { migrated, failed };
  }
}

/**
 * 마이그레이션 필요 여부 확인
 */
export function needsMigration(): boolean {
  const migrated = localStorage.getItem("canva-templates-migrated");
  const hasLocalTemplates = localStorage.getItem("canva-templates");

  return !migrated && !!hasLocalTemplates;
}

/**
 * 캔버스를 썸네일 이미지로 변환
 */
export function generateThumbnail(canvas: any, maxWidth = 300, maxHeight = 200): string {
  const scale = Math.min(maxWidth / canvas.width, maxHeight / canvas.height, 1);

  return canvas.toDataURL({
    format: "png",
    quality: 0.8,
    multiplier: scale,
  });
}
