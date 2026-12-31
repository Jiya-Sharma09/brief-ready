import { SEED_BRIEFS } from '../data/seedData';
import { analyzeBriefLocally, countPillars, deriveTitle, generateEmailDraft } from './mockEngine';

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
      'Cannot reach backend server. Start the backend or switch to Demo Mode in Settings.'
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

function normalizePillarEntry(entry, pillar, index, defaultCategory) {
  if (typeof entry === 'string') {
    return {
      id: `${pillar[0]}-${index + 1}`,
      pillar,
      category: defaultCategory,
      title: entry.trim(),
      citation: null,
      detail:
        pillar === 'confirmed'
          ? 'Explicitly extracted from the client request.'
          : pillar === 'unclear'
          ? 'Flagged as ambiguous or needing clearer acceptance criteria.'
          : 'Not specified in the client request.',
      question:
        pillar === 'confirmed'
          ? undefined
          : `Could you clarify details around "${entry.trim()}"?`,
    };
  }

  const obj = entry && typeof entry === 'object' ? entry : {};
  const citation =
    obj.citation ?? obj.quote ?? obj.exactQuote ?? obj.sourceQuote ?? obj.phrase ?? obj.sourceText ?? obj.evidence ?? null;
  const title =
    obj.title || obj.requirement || obj.item || obj.topic || obj.name || obj.issue || obj.summary || obj.text || `${defaultCategory} #${index + 1}`;
  const detail =
    obj.detail || obj.description || obj.reason || obj.explanation || obj.impact || obj.whyItMatters || obj.note || (pillar === 'confirmed' ? 'Explicitly stated in the original client request.' : pillar === 'unclear' ? 'Ambiguous wording requires clarification before scoping.' : 'Missing critical detail not mentioned in the client request.');
  const question =
    obj.question || obj.clarification || obj.clarifyingQuestion || obj.suggestedQuestion || (pillar === 'confirmed' ? undefined : `Could you clarify "${title}"?`);

  return {
    id: obj.id || `${pillar[0]}-${index + 1}`,
    pillar,
    category: obj.category || obj.type || obj.area || defaultCategory,
    title: String(title),
    citation: typeof citation === 'string' && citation.trim() ? citation.trim() : null,
    detail: String(detail),
    ...(question ? { question: String(question) } : {}),
  };
}

function normalizeAiAnalysisResponse(payload, { rawText, title, clientName, tone, length }, isGuest) {
  const data = payload?.data || payload?.analysis || payload || {};
  const reqs = Array.isArray(data.requirements) ? data.requirements : [];
  const ambs = Array.isArray(data.ambiguities) ? data.ambiguities : [];
  const missing = Array.isArray(data.missingDecisions) ? data.missingDecisions : [];

  const items = [
    ...reqs.map((entry, idx) => normalizePillarEntry(entry, 'confirmed', idx, 'Requirement')),
    ...ambs.map((entry, idx) => normalizePillarEntry(entry, 'unclear', idx, 'Ambiguity')),
    ...missing.map((entry, idx) => normalizePillarEntry(entry, 'missing', idx, 'Missing Decision')),
  ];

  // Attach standalone backend questions to unclear/missing cards without a question, or keep full list
  const rawQuestions = Array.isArray(data.questions) ? data.questions : [];
  const checklist = Array.isArray(data.checklist) ? data.checklist : [];
  const structuredBrief =
    data.brief && typeof data.brief === 'object' && !Array.isArray(data.brief)
      ? data.brief
      : null;

  const computed = countPillars(items);
  const stats = data.statistics && typeof data.statistics === 'object'
    ? {
        confirmed: Number.isFinite(Number(data.statistics.confirmed)) ? Number(data.statistics.confirmed) : computed.confirmed,
        unclear: Number.isFinite(Number(data.statistics.unclear)) ? Number(data.statistics.unclear) : computed.unclear,
        missing: Number.isFinite(Number(data.statistics.missing)) ? Number(data.statistics.missing) : computed.missing,
      }
    : computed;

  const resolvedTitle = (title || '').trim() || structuredBrief?.projectTitle || structuredBrief?.title || deriveTitle(rawText);
  const resolvedClient = (clientName || '').trim() || structuredBrief?.clientName || 'Client Contact';
  const aiSummary =
    (typeof data.summary === 'string' && data.summary.trim()) ||
    `Parsed ${stats.confirmed} confirmed, ${stats.unclear} unclear, and ${stats.missing} missing item(s) with zero assumptions.`;

  const now = new Date().toISOString();
  return {
    id: `${isGuest ? 'guest' : 'brief'}-${Date.now()}`,
    title: resolvedTitle,
    clientName: resolvedClient,
    status: 'active',
    createdAt: now,
    updatedAt: now,
    tone,
    length,
    rawText: rawText.trim(),
    aiSummary,
    statistics: stats,
    items,
    checklist,
    questions: rawQuestions,
    structuredBrief,
    ...(isGuest ? { ephemeral: true } : {}),
  };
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

  /**
   * POST /api/ai/analyze (public endpoint — works for both Guest and Logged-In users)
   * Vite proxies /api/ai -> http://localhost:5001
   */
  async analyzeBrief({ rawText, title, clientName, tone, length }, { isGuest = false } = {}) {
    const settings = loadSettings();

    if (settings.mode === 'live') {
      const requestBody = {
        projectTitle: (title || '').trim() || deriveTitle(rawText),
        clientName: (clientName || '').trim() || 'Client',
        requestText: rawText.trim(),
        preferences: {
          tone: tone || 'professional',
          length: length || 'standard',
        },
      };

      const res = await request('/ai/analyze', {
        method: 'POST',
        body: JSON.stringify(requestBody),
      });

      const normalized = normalizeAiAnalysisResponse(
        res,
        { rawText, title: requestBody.projectTitle, clientName: requestBody.clientName, tone, length },
        isGuest
      );

      // Persist ONLY for logged-in users (Guest Mode stays strictly ephemeral)
      if (!isGuest) {
        const existing = loadStoredBriefs();
        saveStoredBriefs([normalized, ...existing]);
      }
      return normalized;
    }

    // Demo Mode (local zero-assumption engine)
    await new Promise((r) => setTimeout(r, isGuest ? 900 : 1100));
    const brief = analyzeBriefLocally({ rawText, title, clientName, tone, length });
    if (isGuest) {
      return { ...brief, id: `guest-${Date.now()}`, ephemeral: true };
    }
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
