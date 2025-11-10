"use client";

import {
  LayoutTemplate,
  Image,
  Shapes,
  FolderOpen,
  Star,
  Trash2,
  Settings,
  Crown
} from "lucide-react";
import { usePathname } from "next/navigation";

import { Separator } from "@/components/ui/separator";

import { SidebarItem } from "./sidebar-item";

export const SidebarRoutes = () => {
  const pathname = usePathname();

  return (
    <div className="flex flex-col gap-y-4 flex-1">
      {/* Main Navigation */}
      <ul className="flex flex-col gap-y-1 px-3">
        <SidebarItem
          href="/"
          icon={LayoutTemplate}
          label="템플릿"
          isActive={pathname === "/"}
        />
        <SidebarItem
          href="/photos"
          icon={Image}
          label="사진"
        />
        <SidebarItem
          href="/graphics"
          icon={Shapes}
          label="그래픽"
        />
      </ul>

      <div className="px-3">
        <Separator />
      </div>

      {/* Projects & Favorites */}
      <ul className="flex flex-col gap-y-1 px-3">
        <SidebarItem
          href="/projects"
          icon={FolderOpen}
          label="프로젝트"
        />
        <SidebarItem
          href="/favorites"
          icon={Star}
          label="즐겨찾기"
        />
      </ul>

      <div className="px-3">
        <Separator />
      </div>

      {/* Bottom Section */}
      <ul className="flex flex-col gap-y-1 px-3">
        <SidebarItem
          href="/subscription"
          icon={Crown}
          label="Pro로 업그레이드"
        />
        <SidebarItem
          href="/trash"
          icon={Trash2}
          label="휴지통"
        />
        <SidebarItem
          href="/settings"
          icon={Settings}
          label="설정"
        />
      </ul>
    </div>
  );
};
