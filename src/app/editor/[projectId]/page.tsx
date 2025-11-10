"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Loader, TriangleAlert } from "lucide-react";

import { getProject, getTemplates, createProject, type Project } from "@/lib/local-storage";
import { EditorWrapper } from "@/features/editor/components/editor-wrapper";
import { Button } from "@/components/ui/button";

const EditorProjectIdPage = () => {
  const params = useParams();
  const projectId = params?.projectId as string;

  const [project, setProject] = useState<Project | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);

  useEffect(() => {
    if (!projectId) {
      setIsError(true);
      setIsLoading(false);
      return;
    }

    // Handle 'new' route - create a new project
    if (projectId === 'new') {
      const newProject = createProject({
        name: 'Untitled Project',
        json: JSON.stringify({
          version: '5.3.0',
          objects: [],
        }),
        width: 900,
        height: 1200,
      });
      setProject(newProject);
      setIsLoading(false);
      return;
    }

    // Check if it's a template
    const templates = getTemplates();
    const template = templates.find(t => t.id === projectId);

    if (template) {
      // Create a new project from template
      const newProject = createProject({
        name: `${template.name} Copy`,
        json: template.json,
        width: template.width,
        height: template.height,
      });
      setProject(newProject);
      setIsLoading(false);
      return;
    }

    // Load existing project
    const existingProject = getProject(projectId);
    if (existingProject) {
      setProject(existingProject);
    } else {
      setIsError(true);
    }
    setIsLoading(false);
  }, [projectId]);

  if (isLoading || !project) {
    return (
      <div className="h-full flex flex-col items-center justify-center">
        <Loader className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="h-full flex flex-col gap-y-5 items-center justify-center">
        <TriangleAlert className="size-6 text-muted-foreground" />
        <p className="text-muted-foreground text-sm">
          Failed to load project
        </p>
        <Button asChild variant="secondary">
          <Link href="/">
            Back to Home
          </Link>
        </Button>
      </div>
    );
  }

  return <EditorWrapper initialData={project} />
};

export default EditorProjectIdPage;
