import { create } from 'zustand'

export interface ApiKey {
  id: string
  provider: string
  keyValue: string
  isActive: boolean
  createdAt: string
}

interface ApiKeyState {
  apiKeys: ApiKey[]
  isLoading: boolean
  setApiKeys: (keys: ApiKey[]) => void
  addApiKey: (key: ApiKey) => void
  removeApiKey: (id: string) => void
  setLoading: (loading: boolean) => void
}

export const useApiKeyStore = create<ApiKeyState>((set) => ({
  apiKeys: [],
  isLoading: false,
  setApiKeys: (apiKeys) => set({ apiKeys }),
  addApiKey: (key) => set((state) => ({ 
    apiKeys: [key, ...state.apiKeys] 
  })),
  removeApiKey: (id) => set((state) => ({
    apiKeys: state.apiKeys.filter((k) => k.id !== id),
  })),
  setLoading: (isLoading) => set({ isLoading }),
}))
