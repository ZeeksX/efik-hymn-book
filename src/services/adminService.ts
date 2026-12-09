import { CATEGORIES } from '../data/categories';
import type {
  CorrectionStatus,
  CorrectionType,
  SubmittedCorrection,
} from './correctionService';

export type ContentStatus = 'published' | 'draft' | 'archived';
export type UserRole = 'user' | 'admin';
export type UserStatus = 'active' | 'suspended';
export type AudioType = 'vocal' | 'choir' | 'instrumental';
export type AudioStatus = 'processing' | 'ready' | 'failed';
export type { CorrectionStatus, CorrectionType, SubmittedCorrection as Correction };

export interface AdminCategory {
  id: string;
  slug: string;
  name: string;
  description: string;
  hymnCount: number;
  order: number;
  updatedAt: string;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  joinedAt: string;
}

export interface AudioRecording {
  id: string;
  hymnId: string;
  hymnNumber: number;
  hymnTitle: string;
  title: string;
  type: AudioType;
  duration: string;
  status: AudioStatus;
  updatedAt: string;
}

export const adminService = {
  getAdminCategories(): AdminCategory[] {
    return CATEGORIES.map((cat, i) => ({
      id: cat.id,
      slug: cat.slug,
      name: cat.name,
      description: cat.description,
      hymnCount: 0,
      order: i + 1,
      updatedAt: new Date().toISOString(),
    }));
  },

  getAdminUsers(): AdminUser[] {
    return [
      {
        id: 'admin-1',
        name: 'System Admin',
        email: 'admin@efik.local',
        role: 'admin',
        status: 'active',
        joinedAt: new Date().toISOString(),
      },
    ];
  },

  getAudioRecordings(): AudioRecording[] {
    return [];
  },
};
