import { create } from 'zustand'

export type ProjectType = 'ARTICLE' | 'VIDEO' | 'SCRIPT'
export type ProjectStatus = 'DRAFT' | 'GENERATING' | 'COMPLETED' | 'PUBLISHED'

export interface Project {
  id: string
  title: string
  type: ProjectType
  status: ProjectStatus
  content?: string
  outline?: string
  description?: string
  tags?: string
  createdAt: string
  updatedAt: string
}

interface ProjectState {
  projects: Project[]
  currentProject: Project | null
  isLoading: boolean
  setProjects: (projects: Project[]) => void
  setCurrentProject: (project: Project | null) => void
  addProject: (project: Project) => void
  updateProject: (id: string, data: Partial<Project>) => void
  removeProject: (id: string) => void
  setLoading: (loading: boolean) => void
}

export const useProjectStore = create<ProjectState>((set) => ({
  projects: [],
  currentProject: null,
  isLoading: false,
  setProjects: (projects) => set({ projects }),
  setCurrentProject: (project) => set({ currentProject: project }),
  addProject: (project) => set((state) => ({ 
    projects: [project, ...state.projects] 
  })),
  updateProject: (id, data) => set((state) => ({
    projects: state.projects.map((p) => 
      p.id === id ? { ...p, ...data } : p
    ),
    currentProject: state.currentProject?.id === id 
      ? { ...state.currentProject, ...data }
      : state.currentProject,
  })),
  removeProject: (id) => set((state) => ({
    projects: state.projects.filter((p) => p.id !== id),
    currentProject: state.currentProject?.id === id ? null : state.currentProject,
  })),
  setLoading: (isLoading) => set({ isLoading }),
}))
