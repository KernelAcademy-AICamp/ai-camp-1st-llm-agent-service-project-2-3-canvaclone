"use client";

import { useRouter } from "next/navigation";
import { Home, Sparkles, Users, Link2, CreditCard, Sheet, FileText, Presentation, Image, Video } from "lucide-react";

interface NavItem {
  icon: React.ElementType;
  label: string;
  href: string;
  color: string;
}

const navItems: NavItem[] = [
  { icon: Home, label: "홈", href: "/", color: "bg-orange-500" },
  { icon: Sparkles, label: "AI 생성", href: "/create", color: "bg-pink-500" },
  { icon: Users, label: "라운지", href: "/lounge", color: "bg-purple-500" },
  { icon: Link2, label: "링크", href: "/links", color: "bg-cyan-500" },
  { icon: CreditCard, label: "구독", href: "/subscription", color: "bg-green-500" },
  { icon: Sheet, label: "Excel", href: "/editor/excel/new", color: "bg-blue-500" },
  { icon: FileText, label: "Word", href: "/editor/word/new", color: "bg-indigo-500" },
  { icon: Presentation, label: "PPT", href: "/editor/ppt/new", color: "bg-red-500" },
  { icon: Image, label: "이미지", href: "/editor/image/new", color: "bg-yellow-500" },
  { icon: Video, label: "동영상", href: "/editor/video/new", color: "bg-violet-500" },
];

export const IconNavigation = () => {
  const router = useRouter();

  const handleClick = (href: string) => {
    router.push(href);
  };

  return (
    <div className="w-full max-w-5xl mx-auto py-8">
      <div className="grid grid-cols-5 md:grid-cols-10 gap-6">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              onClick={() => handleClick(item.href)}
              className="flex flex-col items-center gap-2 group"
            >
              <div className={`${item.color} rounded-full p-4 transition-shadow duration-200 group-hover:shadow-md`}>
                <Icon className="h-6 w-6 text-white" strokeWidth={2} />
              </div>
              <span className="text-xs font-medium text-gray-700">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
