import { authFetch } from './auth-fetch';

export interface ProjectOption {
  id: string;
  name: string;
  code?: string;
  budget?: number;
}

export async function fetchProjectOptions(): Promise<ProjectOption[]> {
  const res = await authFetch('/api/projects', { cache: 'no-store' });
  const json = await res.json();

  if (!json?.success || !Array.isArray(json.data)) {
    return [];
  }

  return json.data.map((project: any, index: number) => ({
    id: project.id,
    name: project.name || `Project ${index + 1}`,
    code: project.code || project.id,
    budget: Number(project.budget || 0),
  }));
}

export function resolveSelectedProjectId(projects: ProjectOption[]) {
  if (typeof window === 'undefined') return projects[0]?.id || '';

  const storedId = localStorage.getItem('buildflow_selected_project_id');
  const selected = projects.find((project) => project.id === storedId) || projects[0];

  if (selected) {
    localStorage.setItem('buildflow_selected_project_id', selected.id);
  } else {
    localStorage.removeItem('buildflow_selected_project_id');
  }

  return selected?.id || '';
}

export function persistSelectedProjectId(id: string) {
  if (typeof window !== 'undefined' && id) {
    localStorage.setItem('buildflow_selected_project_id', id);
  }
}
