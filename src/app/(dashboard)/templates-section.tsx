"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Loader } from "lucide-react";

import { getTemplates as getS3Templates, TemplateMetadata, needsMigration, migrateLocalStorageTemplates } from "@/lib/template-service";

import { TemplateCard } from "./template-card";
import { CategoryFilter } from "./category-filter";

interface TemplatesSectionProps {
  searchQuery?: string;
}

export const TemplatesSection = ({ searchQuery = "" }: TemplatesSectionProps) => {
  const router = useRouter();
  const [allTemplates, setAllTemplates] = useState<TemplateMetadata[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState("all");

  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = async () => {
    // localStorage → S3 마이그레이션 확인
    if (needsMigration()) {
      const result = await migrateLocalStorageTemplates();
    }

    // S3에서 템플릿 로드
    const loadedTemplates = await getS3Templates();
    setAllTemplates(loadedTemplates);
    setIsLoading(false);
  };

  // 카테고리 및 검색 필터링
  const filteredTemplates = useMemo(() => {
    let filtered = allTemplates;

    // 카테고리 필터링
    if (selectedCategory !== "all") {
      filtered = filtered.filter((template) => {
        const category = template.metadata?.category?.toLowerCase() || "";
        return category === selectedCategory.toLowerCase();
      });
    }

    // 검색 필터링
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((template) => {
        const name = template.metadata?.name?.toLowerCase() || "";
        const width = template.metadata?.width || "";
        const height = template.metadata?.height || "";

        return name.includes(query) ||
               width.includes(query) ||
               height.includes(query);
      });
    }

    return filtered;
  }, [allTemplates, searchQuery, selectedCategory]);

  const onClick = (template: TemplateMetadata) => {
    // 템플릿에서 새 프로젝트 생성
    router.push(`/editor/new?template=${template.id}`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="font-semibold text-2xl mb-2">
          템플릿 둘러보기
        </h3>
        {!isLoading && (
          <>
            <p className="text-muted-foreground text-sm mb-4">
              {searchQuery ? `"${searchQuery}" 검색 결과 ${filteredTemplates.length}개` : `총 ${allTemplates.length}개의 템플릿`}
            </p>
            <CategoryFilter
              selectedCategory={selectedCategory}
              onCategoryChange={setSelectedCategory}
            />
          </>
        )}
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <Loader className="size-8 text-muted-foreground animate-spin" />
        </div>
      ) : !filteredTemplates.length ? (
        <div className="flex flex-col items-center justify-center h-64 text-muted-foreground border-2 border-dashed rounded-xl">
          <p className="text-lg font-medium">
            {searchQuery ? "검색 결과가 없습니다" : "템플릿이 없습니다"}
          </p>
          <p className="text-sm mt-2">
            {searchQuery ? "다른 검색어를 시도해보세요" : "새로운 디자인을 만들어보세요"}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {filteredTemplates.map((template) => (
            <TemplateCard
              key={template.id}
              title={template.metadata?.name || "Untitled"}
              imageSrc={template.thumbnailUrl || ""}
              onClick={() => onClick(template)}
              disabled={false}
              description={`${template.metadata?.width || "?"} x ${template.metadata?.height || "?"} px`}
              width={parseInt(template.metadata?.width || "800")}
              height={parseInt(template.metadata?.height || "600")}
              isPro={false}
            />
          ))}
        </div>
      )}
    </div>
  );
};
