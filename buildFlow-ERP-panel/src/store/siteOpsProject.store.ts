import { create } from 'zustand';

export interface SiteOpsProject {
  id: string;
  name: string;
  code: string;
  location: string;
  status: string;
}

export const ALL_SITE_OPS_PROJECT: SiteOpsProject = {
  id: 'ALL',
  name: 'All Projects',
  code: 'ALL',
  location: 'Multiple Sites',
  status: 'Active',
};

interface SiteOpsProjectState {
  selectedProjectId: string;
  projects: SiteOpsProject[];
  setSelectedProjectId: (id: string) => void;
  setProjects: (projects: SiteOpsProject[]) => void;
  getSelectedProject: () => SiteOpsProject;
}

export const useSiteOpsProjectStore = create<SiteOpsProjectState>((set, get) => ({
  selectedProjectId: 'ALL',
  projects: [ALL_SITE_OPS_PROJECT],
  setSelectedProjectId: (id: string) => set({ selectedProjectId: id }),
  setProjects: (projects: SiteOpsProject[]) => set((state) => {
    const nextProjects = [ALL_SITE_OPS_PROJECT, ...projects];
    const selectedExists = nextProjects.some((project) => project.id === state.selectedProjectId);
    return {
      projects: nextProjects,
      selectedProjectId: selectedExists ? state.selectedProjectId : 'ALL',
    };
  }),
  getSelectedProject: () => {
    const { selectedProjectId, projects } = get();
    return projects.find((p) => p.id === selectedProjectId) || projects[0];
  },
}));
