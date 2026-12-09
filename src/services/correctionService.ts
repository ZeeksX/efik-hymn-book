import { apiRequest } from './apiClient';
import { getCachedEfikHymns } from '../features/hymns/efikHymnStore';

export type CorrectionStatus = 'pending' | 'reviewing' | 'accepted' | 'rejected';
export type CorrectionType = 'lyrics' | 'title' | 'chorus' | 'other';

export interface SubmittedCorrection {
  id: string;
  hymnNumber?: number;
  hymnTitle?: string;
  type: CorrectionType;
  currentText?: string;
  suggestedText?: string;
  message: string;
  submittedBy: string;
  submittedAt: string;
  status: CorrectionStatus;
}

export interface SubmitCorrectionInput {
  hymnNumber?: number;
  hymnTitle?: string;
  type?: CorrectionType;
  currentText?: string;
  suggestedText?: string;
  message: string;
  submittedBy?: string;
}

const LOCAL_CORRECTIONS_KEY = 'efik_hymns_submitted_corrections';
const LEGACY_SEED_KEY = 'efik_hymns_admin_corrections_seen';

function loadLocalCorrections(): SubmittedCorrection[] {
  try {
    localStorage.removeItem(LEGACY_SEED_KEY);
    const raw = localStorage.getItem(LOCAL_CORRECTIONS_KEY);
    return raw ? (JSON.parse(raw) as SubmittedCorrection[]) : [];
  } catch {
    return [];
  }
}

function saveLocalCorrections(items: SubmittedCorrection[]): void {
  try {
    localStorage.setItem(LOCAL_CORRECTIONS_KEY, JSON.stringify(items));
  } catch {
    // storage unavailable
  }
}

export const correctionService = {
  /**
   * Public — any user can submit a correction without signing in.
   * Sends to backend POST /api/v1/corrections and caches locally as fallback.
   */
  async submit(input: SubmitCorrectionInput): Promise<SubmittedCorrection> {
    const resolvedTitle =
      input.hymnTitle ||
      (input.hymnNumber
        ? getCachedEfikHymns()?.byNumber.get(input.hymnNumber)?.title
        : undefined);

    const payload = {
      hymnNumber: input.hymnNumber,
      hymnTitle: resolvedTitle,
      type: input.type ?? 'lyrics',
      currentText: input.currentText?.trim() || undefined,
      suggestedText: input.suggestedText?.trim() || undefined,
      message: input.message.trim(),
      submittedBy: input.submittedBy?.trim() || 'Worshipper',
    };

    try {
      const created = await apiRequest<SubmittedCorrection>('/api/v1/corrections', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return created;
    } catch {
      const localEntry: SubmittedCorrection = {
        id: `local-${Date.now()}`,
        hymnNumber: payload.hymnNumber,
        hymnTitle: payload.hymnTitle,
        type: payload.type,
        currentText: payload.currentText,
        suggestedText: payload.suggestedText,
        message: payload.message,
        submittedBy: payload.submittedBy,
        submittedAt: new Date().toISOString(),
        status: 'pending',
      };
      const existing = loadLocalCorrections();
      saveLocalCorrections([localEntry, ...existing].slice(0, 100));
      return localEntry;
    }
  },

  /**
   * Admin — fetch all submitted corrections from backend, merged with any
   * locally queued corrections. No fake/old-hymn seed data.
   */
  async listAll(): Promise<SubmittedCorrection[]> {
    const local = loadLocalCorrections();
    try {
      const remote = await apiRequest<SubmittedCorrection[]>('/api/v1/corrections');
      const seen = new Set(remote.map((c) => c.id));
      const merged = [...remote, ...local.filter((c) => !seen.has(c.id))];
      return merged.sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
    } catch {
      return local.sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
    }
  },

  /**
   * Admin — update correction status (reviewing / accepted / rejected).
   */
  async updateStatus(
    id: string,
    status: CorrectionStatus
  ): Promise<SubmittedCorrection[]> {
    if (!id.startsWith('local-')) {
      try {
        await apiRequest(`/api/v1/corrections/${id}`, {
          method: 'PATCH',
          body: JSON.stringify({ status }),
        });
      } catch {
        // fall through to local update if offline
      }
    }

    const local = loadLocalCorrections();
    const updatedLocal = local.map((c) => (c.id === id ? { ...c, status } : c));
    saveLocalCorrections(updatedLocal);

    return this.listAll();
  },
};
