import Image from "next/image";
import { Crown } from "lucide-react";

import { cn } from "@/lib/utils";

interface TemplateCardProps {
  imageSrc: string;
  title: string;
  onClick: () => void;
  disabled?: boolean;
  description: string;
  width: number;
  height: number;
  isPro: boolean | null;
};

export const TemplateCard = ({
  imageSrc,
  title,
  onClick,
  disabled,
  description,
  height,
  width,
  isPro
}: TemplateCardProps) => {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "space-y-3 group text-left flex flex-col",
        disabled ? "cursor-not-allowed opacity-75" : "cursor-pointer"
      )}
    >
      <div
        style={{ aspectRatio: `${width}/${height}` }}
        className="relative rounded-xl h-full w-full overflow-hidden border border-gray-200 shadow-sm group-hover:shadow-lg transition-shadow duration-200"
      >
        {imageSrc ? (
          <Image
            fill
            src={imageSrc}
            alt={title}
            className="object-cover"
          />
        ) : (
          <div className="w-full h-full bg-muted flex items-center justify-center">
            <p className="text-muted-foreground text-xs">No preview</p>
          </div>
        )}
        {isPro && (
          <div className="absolute top-2 right-2 h-10 w-10 flex items-center justify-center bg-black/50 rounded-full">
            <Crown className="size-5 fill-yellow-500 text-yellow-500" />
          </div>
        )}
        <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 absolute inset-0 bg-black/40 flex items-center justify-center rounded-xl">
          <p className="text-white font-semibold text-sm">
            에디터에서 열기
          </p>
        </div>
      </div>
      <div className="space-y-1 px-1">
        <p className="text-sm font-semibold text-gray-900 group-hover:text-[#0073ff] transition-colors duration-200">
          {title}
        </p>
        <p className="text-xs text-muted-foreground">
          {description}
        </p>
      </div>
    </button>
  )
}