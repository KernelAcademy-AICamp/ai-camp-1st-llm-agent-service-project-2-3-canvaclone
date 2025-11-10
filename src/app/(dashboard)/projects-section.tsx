"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import {
  CopyIcon,
  FileIcon,
  Loader,
  MoreHorizontal,
  Trash
} from "lucide-react";

import { getProjects, deleteProject, duplicateProject, type Project } from "@/lib/local-storage";

import {
  DropdownMenuContent,
  DropdownMenu,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableRow,
  TableBody,
  TableCell,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/hooks/use-confirm";

export const ProjectsSection = () => {
  const [ConfirmDialog, confirm] = useConfirm(
    "Are you sure?",
    "You are about to delete this project.",
  );
  const router = useRouter();
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadProjects = () => {
    const loadedProjects = getProjects();
    setProjects(loadedProjects);
    setIsLoading(false);
  };

  useEffect(() => {
    loadProjects();
  }, []);

  const onCopy = (id: string) => {
    const duplicated = duplicateProject(id);
    if (duplicated) {
      loadProjects();
    }
  };

  const onDelete = async (id: string) => {
    const ok = await confirm();
    if (!ok) return;

    deleteProject(id);
    loadProjects();
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <h3 className="font-semibold text-lg">
          Recent projects
        </h3>
        <div className="flex items-center justify-center h-32">
          <Loader className="size-6 animate-spin text-muted-foreground" />
        </div>
      </div>
    );
  }

  if (!projects.length) {
    return (
      <div className="space-y-4">
        <h3 className="font-semibold text-lg">
          Recent projects
        </h3>
        <div className="flex flex-col gap-y-4 items-center justify-center h-32">
          <FileIcon className="size-6 text-muted-foreground" />
          <p className="text-muted-foreground text-sm">
            No projects found
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <ConfirmDialog />
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-2xl">
          최근 프로젝트
        </h3>
        <p className="text-sm text-muted-foreground">
          {projects.length}개의 프로젝트
        </p>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
        {projects.map((project) => (
          <div
            key={project.id}
            className="group cursor-pointer"
            onClick={() => router.push(`/editor/${project.id}`)}
          >
            <div className="relative aspect-[4/3] rounded-xl border border-gray-200 bg-gray-50 overflow-hidden shadow-sm group-hover:shadow-lg transition-shadow duration-200">
              <div className="absolute inset-0 flex items-center justify-center">
                <FileIcon className="size-12 text-gray-300" />
              </div>
              <div className="absolute top-2 right-2 z-10">
                <DropdownMenu modal={false}>
                  <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 bg-white/80 hover:bg-white"
                    >
                      <MoreHorizontal className="size-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    <DropdownMenuItem
                      className="cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation();
                        onCopy(project.id);
                      }}
                    >
                      <CopyIcon className="size-4 mr-2" />
                      복사하기
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      className="cursor-pointer text-red-600"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDelete(project.id);
                      }}
                    >
                      <Trash className="size-4 mr-2" />
                      삭제
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
              <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 absolute inset-0 bg-black/40 flex items-center justify-center rounded-xl">
                <p className="text-white font-semibold text-sm">
                  편집하기
                </p>
              </div>
            </div>
            <div className="mt-3 space-y-1 px-1">
              <p className="text-sm font-semibold text-gray-900 truncate group-hover:text-[#0073ff] transition-colors duration-200">
                {project.name}
              </p>
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>{project.width} x {project.height}</span>
                <span>{formatDistanceToNow(new Date(project.updatedAt), { addSuffix: true })}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
