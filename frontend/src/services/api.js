import { SEED_BRIEFS } from '../data/seedData';
import { analyzeBriefLocally, generateEmailDraft } from './mockEngine';

export const AUTH_STORAGE_KEYS = {
  token: 'briefready_token',
  user: 'briefready_user',
  briefs: 'briefready_briefs_v1',
  settings: 'briefready_settings_v1',
};

export const GUEST_MAX_ANALYSES = 5;

export const DEFAULT_SETTINGS = {
  apiUrl: import.meta.env.VITE_API_URL || '/api',
  defaultTone: 'professional',
  defaultLength: 'standard',
  mode: 'live', // 'live' (Express backend at localhost:5000/api) | 'demo' (local mock)
};

export function getStoredToken() {
  try {
    return localStorage.getItem(AUTH_STORAGE_KEYS.token);
  } catch {
    return null;
  }
}

export function loadSettings() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEYS.settings);
    return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(next) {
  localStorage.setItem(AUTH_STORAGE_KEYS.settings, JSON.stringify(next));
}

export function loadStoredUser() {
  try {
    const token = getStoredToken();
    const raw = localStorage.getItem(AUTH_STORAGE_KEYS.user);
    if (!token || !raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export function saveStoredSession(user, token) {
  if (user) {
    localStorage.setItem(AUTH_STORAGE_KEYS.user, JSON.stringify(user));
  } else {
    localStorage.removeItem(AUTH_STORAGE_KEYS.user);
  }
  if (token) {
    localStorage.setItem(AUTH_STORAGE_KEYS.token, token);
  } else {
    localStorage.removeItem(AUTH_STORAGE_KEYS.token);
  }
}

export function loadStoredBriefs() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEYS.briefs);
    if (!raw) {
      localStorage.setItem(AUTH_STORAGE_KEYS.briefs, JSON.stringify(SEED_BRIEFS));
      return SEED_BRIEFS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : SEED_BRIEFS;
  } catch {
    return SEED_BRIEFS;
  }
}

export function saveStoredBriefs(briefs) {
  localStorage.setItem(AUTH_STORAGE_KEYS.briefs, JSON.stringify(briefs));
}

export function resetDemoBriefs() {
  localStorage.setItem(AUTH_STORAGE_KEYS.briefs, JSON.stringify(SEED_BRIEFS));
  return SEED_BRIEFS;
}

async function request(path, options = {}) {
  const settings = loadSettings();
  const token = getStoredToken();
  const url = `${settings.apiUrl.replace(/\/$/, '')}${path}`;

  let res;
  try {
    res = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      },
    });
  } catch {
    const netErr = new Error(
      'Cannot reach backend server (http://localhost:5000). Start the backend or switch to Demo Mode in Settings.'
    );
    netErr.status = 0;
    throw netErr;
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      res.status === 429
        ? data.message || 'Too many requests. Please wait a few seconds before trying again.'
        : data.message || data.error || `Request failed (${res.status})`;
    const err = new Error(message);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const api = {
  /**
   * POST /api/auth/register
   * Request body: { username, email, password }
   * Success (201): { message, user: { id, username } } — NO JWT returned.
   */
  async register({ username, email, password }) {
    const settings = loadSettings();
    if (settings.mode === 'live') {
      return request('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ username, email, password }),
      });
    }
    await new Promise((r) => setTimeout(r, 450));
    if (!username || !email || !password) {
      const err = new Error('Please provide username, email, and password');
      err.status = 400;
      throw err;
    }
    return {
      message: 'User registered successfully',
      user: {
        id: `demo-${Date.now()}`,
        username,
      },
    };
  },

  /**
   * POST /api/auth/login
   * Request body: { email, password }
   * Success (200): { message, user: { id, username, email }, token }
   */
  async login({ email, password }) {
    const settings = loadSettings();
    if (settings.mode === 'live') {
      const data = await request('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      if (data.token) {
        saveStoredSession(data.user, data.token);
      }
      return data.user;
    }
    await new Promise((r) => setTimeout(r, 450));
    const derivedUsername = email
      .split('@')[0]
      .replace(/[^a-zA-Z0-9_.-]+/g, '_')
      .toLowerCase();
    const user = {
      id: 'demo-user',
      username: derivedUsername || 'briefready_dev',
      email,
    };
    saveStoredSession(user, 'demo-jwt-token');
    return user;
  },

  logout() {
    saveStoredSession(null, null);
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

  async analyzeBrief({ rawText, title, clientName, tone, length }, { isGuest = false } = {}) {
    const settings = loadSettings();

    // Guest mode is ephemeral: never save to DB history or localStorage
    if (isGuest) {
      if (settings.mode === 'live') {
        try {
          const data = await request('/briefs/analyze', {
            method: 'POST',
            body: JSON.stringify({ rawText, title, clientName, tone, length, guest: true }),
          });
          return { ...(data.brief || data), ephemeral: true };
        } catch {
          // If backend analysis endpoint isn't wired or requires auth yet, fall back locally
        }
      }
      await new Promise((r) => setTimeout(r, 950));
      const brief = analyzeBriefLocally({ rawText, title, clientName, tone, length });
      return { ...brief, id: `guest-${Date.now()}`, ephemeral: true };
    }

    if (settings.mode === 'live') {
      try {
        const data = await request('/briefs/analyze', {
          method: 'POST',
          body: JSON.stringify({ rawText, title, clientName, tone, length }),
        });
        return data.brief || data;
      } catch (err) {
        // Re-throw auth/rate errors so user knows; fall back gracefully only if route isn't built (404)
        if (err.status === 401 || err.status === 403 || err.status === 429) {
          throw err;
        }
      }
    }

    await new Promise((r) => setTimeout(r, 1100));
    const brief = analyzeBriefLocally({ rawText, title, clientName, tone, length });
    const existing = loadStoredBriefs();
    saveStoredBriefs([brief, ...existing]);
    return brief;
  },

  async updateBrief(id, patch, { isGuest = false } = {}) {
    if (isGuest) return null;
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

  async deleteBrief(id, { isGuest = false } = {}) {
    if (isGuest) return [];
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
    if (settings.mode === 'live' && !brief.ephemeral) {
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
