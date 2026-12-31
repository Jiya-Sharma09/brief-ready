import { SEED_BRIEFS } from '../data/seedData';
import { analyzeBriefLocally, generateEmailDraft } from './mockEngine';

const STORAGE_KEYS = {
  briefs: 'briefready_briefs_v1',
  user: 'briefready_user_v1',
  token: 'briefready_token_v1',
  settings: 'briefready_settings_v1',
  mode: 'briefready_api_mode_v1',
};

export const DEFAULT_SETTINGS = {
  apiUrl: import.meta.env.VITE_API_URL || '/api',
  defaultTone: 'professional',
  defaultLength: 'standard',
  mode: 'demo', // 'demo' | 'live'
};

export function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.settings);
    return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(next) {
  localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(next));
}

export function loadStoredUser() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.user);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveStoredUser(user, token) {
  if (user) localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(user));
  else localStorage.removeItem(STORAGE_KEYS.user);
  if (token) localStorage.setItem(STORAGE_KEYS.token, token);
  else localStorage.removeItem(STORAGE_KEYS.token);
}

export function loadStoredBriefs() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.briefs);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.briefs, JSON.stringify(SEED_BRIEFS));
      return SEED_BRIEFS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : SEED_BRIEFS;
  } catch {
    return SEED_BRIEFS;
  }
}

export function saveStoredBriefs(briefs) {
  localStorage.setItem(STORAGE_KEYS.briefs, JSON.stringify(briefs));
}

export function resetDemoBriefs() {
  localStorage.setItem(STORAGE_KEYS.briefs, JSON.stringify(SEED_BRIEFS));
  return SEED_BRIEFS;
}

async function request(path, options = {}) {
  const settings = loadSettings();
  const token = localStorage.getItem(STORAGE_KEYS.token);
  const url = `${settings.apiUrl.replace(/\/$/, '')}${path}`;
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  async login({ email, password }) {
    const settings = loadSettings();
    if (settings.mode === 'live') {
      const data = await request('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      saveStoredUser(data.user, data.token);
      return data.user;
    }
    await new Promise((r) => setTimeout(r, 450));
    const name = email.split('@')[0].replace(/[._-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    const user = { id: 'demo-user', name: name || 'Priya Nair', email, verified: true, role: 'Freelance Full-Stack Engineer' };
    saveStoredUser(user, 'demo-jwt-token');
    return user;
  },

  async register({ name, email, password }) {
    const settings = loadSettings();
    if (settings.mode === 'live') {
      return request('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password }),
      });
    }
    await new Promise((r) => setTimeout(r, 550));
    return {
      pendingVerification: true,
      email,
      name,
      message: 'Verification email sent via Resend (simulated in demo mode).',
    };
  },

  async verifyEmail({ email, name }) {
    const settings = loadSettings();
    if (settings.mode === 'live') {
      const data = await request('/auth/verify-email', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      saveStoredUser(data.user, data.token);
      return data.user;
    }
    await new Promise((r) => setTimeout(r, 400));
    const user = {
      id: 'demo-user',
      name: name || email.split('@')[0],
      email,
      verified: true,
      role: 'Freelance Software Engineer',
    };
    saveStoredUser(user, 'demo-jwt-token');
    return user;
  },

  logout() {
    saveStoredUser(null, null);
  },

  async listBriefs() {
    const settings = loadSettings();
    if (settings.mode === 'live') {
      try {
        const data = await request('/briefs');
        return Array.isArray(data) ? data : data.briefs || [];
      } catch {
        return loadStoredBriefs();
      }
    }
    return loadStoredBriefs();
  },

  async analyzeBrief({ rawText, title, clientName, tone, length }) {
    const settings = loadSettings();
    if (settings.mode === 'live') {
      const data = await request('/briefs/analyze', {
        method: 'POST',
        body: JSON.stringify({ rawText, title, clientName, tone, length }),
      });
      return data.brief || data;
    }
    await new Promise((r) => setTimeout(r, 1250));
    const brief = analyzeBriefLocally({ rawText, title, clientName, tone, length });
    const existing = loadStoredBriefs();
    saveStoredBriefs([brief, ...existing]);
    return brief;
  },

  async updateBrief(id, patch) {
    const settings = loadSettings();
    if (settings.mode === 'live') {
      try {
        const data = await request(`/briefs/${id}`, {
          method: 'PATCH',
          body: JSON.stringify(patch),
        });
        return data.brief || data;
      } catch {
        // fallback below
      }
    }
    const existing = loadStoredBriefs();
    const updated = existing.map((b) =>
      b.id === id ? { ...b, ...patch, updatedAt: new Date().toISOString() } : b
    );
    saveStoredBriefs(updated);
    return updated.find((b) => b.id === id);
  },

  async deleteBrief(id) {
    const settings = loadSettings();
    if (settings.mode === 'live') {
      try {
        await request(`/briefs/${id}`, { method: 'DELETE' });
      } catch {
        // fallback below
      }
    }
    const existing = loadStoredBriefs();
    const next = existing.filter((b) => b.id !== id);
    saveStoredBriefs(next);
    return next;
  },

  async generateDraft(brief, options) {
    const settings = loadSettings();
    if (settings.mode === 'live') {
      try {
        return await request(`/briefs/${brief.id}/email-draft`, {
          method: 'POST',
          body: JSON.stringify(options),
        });
      } catch {
        return generateEmailDraft(brief, options);
      }
    }
    return generateEmailDraft(brief, options);
  },
};
