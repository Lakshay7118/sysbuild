import { create } from 'zustand';

export interface SiteOpsProject {
  id: string;
  name: string;
  code: string;
  location: string;
  status: string;
}

export const SITE_OPS_PROJECTS: SiteOpsProject[] = [
  { id: 'ALL', name: 'All Projects', code: 'ALL', location: 'Multiple Sites', status: 'Active' },
  { id: 'proj-1', name: 'ABC Tower', code: 'ABC-TWR', location: 'Sydney CBD', status: 'In Progress' },
  { id: 'proj-2', name: 'Metro Station Block C', code: 'MST-BLK', location: 'North Sydney', status: 'In Progress' },
  { id: 'proj-3', name: 'Airport Terminal Phase 2', code: 'ATP-PH2', location: 'Western Sydney', status: 'Planning' },
  { id: 'proj-4', name: 'Harbour Bridge Expansion', code: 'HBE-EXP', location: 'The Rocks', status: 'In Progress' },
];

interface SiteOpsProjectState {
  selectedProjectId: string;
  projects: SiteOpsProject[];
  setSelectedProjectId: (id: string) => void;
  getSelectedProject: () => SiteOpsProject;
}

export const useSiteOpsProjectStore = create<SiteOpsProjectState>((set, get) => ({
  selectedProjectId: 'ALL',
  projects: SITE_OPS_PROJECTS,
  setSelectedProjectId: (id: string) => set({ selectedProjectId: id }),
  getSelectedProject: () => {
    const { selectedProjectId, projects } = get();
    return projects.find((p) => p.id === selectedProjectId) || projects[0];
  },
}));
