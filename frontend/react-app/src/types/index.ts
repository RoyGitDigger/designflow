export type AssetStatus = 'draft' | 'in_review' | 'approved' | 'rejected' | 'archived'

export interface Asset {
  id: string
  name: string
  description: string
  status: AssetStatus
  team: string
  createdBy: string
  createdAt: string
  updatedAt: string
  fileUrl: string
  fileType: string
  fileSize: number
  tags: string[]
  version: number
}

export interface Comment {
  id: string
  assetId: string
  userId: string
  userName: string
  content: string
  createdAt: string
}

export interface Notification {
  id: string
  userId: string
  type: 'status_change' | 'comment' | 'mention'
  message: string
  assetId?: string
  assetName?: string
  read: boolean
  createdAt: string
}

export interface User {
  id: string
  name: string
  email: string
  team: string
  role: 'designer' | 'reviewer' | 'admin'
}
