// LocalStorage utilities for project management

// Simple UUID generator fallback
function generateUUID(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  // Fallback for browsers that don't support crypto.randomUUID
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

export interface Project {
  id: string;
  name: string;
  json: string;
  width: number;
  height: number;
  thumbnailUrl?: string;
  createdAt: string;
  updatedAt: string;
  isTemplate?: boolean;
}

const PROJECTS_KEY = 'canva-projects';
const TEMPLATES_KEY = 'canva-templates';

// Get all projects from localStorage
export function getProjects(): Project[] {
  if (typeof window === 'undefined') return [];

  const data = localStorage.getItem(PROJECTS_KEY);
  return data ? JSON.parse(data) : [];
}

// Get a single project by ID
export function getProject(id: string): Project | null {
  const projects = getProjects();
  return projects.find(p => p.id === id) || null;
}

// Create a new project
export function createProject(data: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>): Project {
  const projects = getProjects();

  const newProject: Project = {
    ...data,
    id: generateUUID(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  projects.push(newProject);
  localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects));

  return newProject;
}

// Update an existing project
export function updateProject(id: string, data: Partial<Pick<Project, 'name' | 'json' | 'width' | 'height' | 'thumbnailUrl'>>): Project | null {
  const projects = getProjects();
  const index = projects.findIndex(p => p.id === id);

  if (index === -1) return null;

  projects[index] = {
    ...projects[index],
    ...data,
    updatedAt: new Date().toISOString(),
  };

  localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects));

  return projects[index];
}

// Delete a project
export function deleteProject(id: string): boolean {
  const projects = getProjects();
  const filtered = projects.filter(p => p.id !== id);

  if (filtered.length === projects.length) return false;

  localStorage.setItem(PROJECTS_KEY, JSON.stringify(filtered));
  return true;
}

// Duplicate a project
export function duplicateProject(id: string): Project | null {
  const original = getProject(id);
  if (!original) return null;

  return createProject({
    name: `${original.name} (Copy)`,
    json: original.json,
    width: original.width,
    height: original.height,
    thumbnailUrl: original.thumbnailUrl,
    isTemplate: false,
  });
}

// Get all templates
export function getTemplates(): Project[] {
  if (typeof window === 'undefined') return [];

  const data = localStorage.getItem(TEMPLATES_KEY);
  return data ? JSON.parse(data) : [];
}

// Initialize with default templates if none exist
export function initializeTemplates() {
  const existing = getTemplates();
  if (existing.length > 0) return;

  const defaultTemplates: Project[] = [
    {
      id: 'template-1',
      name: 'Blank Canvas',
      json: JSON.stringify({
        version: '5.3.0',
        objects: [
          {
            type: 'rect',
            version: '5.3.0',
            width: 900,
            height: 1200,
            fill: '#ffffff',
            stroke: '#e5e7eb',
            strokeWidth: 2,
            left: 0,
            top: 0,
            selectable: false,
            name: 'clip'
          }
        ],
      }),
      width: 900,
      height: 1200,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isTemplate: true,
    },
    {
      id: 'template-2',
      name: 'Social Media Post',
      json: JSON.stringify({
        version: '5.3.0',
        objects: [
          {
            type: 'rect',
            version: '5.3.0',
            width: 1080,
            height: 1080,
            fill: '#ffffff',
            stroke: '#e5e7eb',
            strokeWidth: 2,
            left: 0,
            top: 0,
            selectable: false,
            name: 'clip'
          }
        ],
      }),
      width: 1080,
      height: 1080,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isTemplate: true,
    },
    {
      id: 'template-3',
      name: 'Presentation',
      json: JSON.stringify({
        version: '5.3.0',
        objects: [
          {
            type: 'rect',
            version: '5.3.0',
            width: 1920,
            height: 1080,
            fill: '#ffffff',
            stroke: '#e5e7eb',
            strokeWidth: 2,
            left: 0,
            top: 0,
            selectable: false,
            name: 'clip'
          }
        ],
      }),
      width: 1920,
      height: 1080,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isTemplate: true,
    },
  ];

  localStorage.setItem(TEMPLATES_KEY, JSON.stringify(defaultTemplates));
}
