import { create } from 'zustand'
import { Asset, Notification, User } from '@/types'

interface AppState {
  user: User | null
  assets: Asset[]
  selectedAsset: Asset | null
  notifications: Notification[]
  sidebarOpen: boolean

  setUser: (user: User | null) => void
  setAssets: (assets: Asset[]) => void
  setSelectedAsset: (asset: Asset | null) => void
  setNotifications: (notifications: Notification[]) => void
  addNotification: (notification: Notification) => void
  markNotificationRead: (id: string) => void
  toggleSidebar: () => void
}

export const useStore = create<AppState>((set) => ({
  user: {
    id: 'u1',
    name: 'Jordan Rivers',
    email: 'jordan@designflow.io',
    team: 'Footwear Innovation',
    role: 'designer',
  },
  assets: [],
  selectedAsset: null,
  notifications: [],
  sidebarOpen: true,

  setUser: (user) => set({ user }),
  setAssets: (assets) => set({ assets }),
  setSelectedAsset: (asset) => set({ selectedAsset: asset }),
  setNotifications: (notifications) => set({ notifications }),
  addNotification: (notification) =>
    set((state) => ({ notifications: [notification, ...state.notifications] })),
  markNotificationRead: (id) =>
    set((state) => ({
      notifications: state.notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n
      ),
    })),
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
}))
