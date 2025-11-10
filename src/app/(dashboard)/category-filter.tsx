"use client";

import { cn } from "@/lib/utils";

interface Category {
  id: string;
  label: string;
}

const categories: Category[] = [
  { id: "all", label: "전체" },
  { id: "presentation", label: "프레젠테이션" },
  { id: "social", label: "소셜 미디어" },
  { id: "document", label: "문서" },
  { id: "poster", label: "포스터" },
  { id: "infographic", label: "인포그래픽" },
  { id: "card", label: "카드" },
  { id: "resume", label: "이력서" },
];

interface CategoryFilterProps {
  selectedCategory: string;
  onCategoryChange: (categoryId: string) => void;
}

export const CategoryFilter = ({ selectedCategory, onCategoryChange }: CategoryFilterProps) => {
  return (
    <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
      {categories.map((category) => (
        <button
          key={category.id}
          onClick={() => onCategoryChange(category.id)}
          className={cn(
            "px-4 py-2 rounded-full text-sm font-medium transition-all whitespace-nowrap",
            selectedCategory === category.id
              ? "bg-[#0073ff] text-white shadow-md"
              : "bg-gray-100 text-gray-700 hover:bg-gray-200"
          )}
        >
          {category.label}
        </button>
      ))}
    </div>
  );
};
