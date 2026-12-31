import { SEED_BRIEFS } from '../data/seedData';
import { analyzeBriefLocally, countPillars, deriveTitle, generateEmailDraft } from './mockEngine';

export const DEPLOYED_API_URL = 'https://brief-ready-rl53.onrender.com/api';

export const AUTH_STORAGE_KEYS = {
  token: 'briefready_token',
  user: 'briefready_user',
  briefs: 'briefready_briefs_v1',
  settings: 'briefready_settings_v1',
};

export const GUEST_MAX_ANALYSES = 5;

export const DEFAULT_SETTINGS = {
  apiUrl: import.meta.env.VITE_API_URL || DEPLOYED_API_URL,
  defaultTone: 'professional',
  defaultLength: 'standard',
  mode: 'live', // 'live' (deployed Render backend) | 'demo' (local mock)
};

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value) {
  return typeof value === 'string' && UUID_REGEX.test(value.trim());
}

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
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_SETTINGS, ...parsed };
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
  const baseUrl = (settings.apiUrl || DEPLOYED_API_URL).replace(/\/$/, '');
  const url = `${baseUrl}${path}`;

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
      `Cannot reach backend (${baseUrl}). Check your connection or switch to Demo Mode.`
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
    obj.citation ??
    obj.quote ??
    obj.exactQuote ??
    obj.sourceQuote ??
    obj.phrase ??
    obj.sourceText ??
    obj.evidence ??
    null;
  const title =
    obj.title ||
    obj.requirement ||
    obj.item ||
    obj.topic ||
    obj.name ||
    obj.issue ||
    obj.summary ||
    obj.text ||
    `${defaultCategory} #${index + 1}`;
  const detail =
    obj.detail ||
    obj.description ||
    obj.reason ||
    obj.explanation ||
    obj.impact ||
    obj.whyItMatters ||
    obj.note ||
    (pillar === 'confirmed'
      ? 'Explicitly stated in the original client request.'
      : pillar === 'unclear'
      ? 'Ambiguous wording requires clarification before scoping.'
      : 'Missing critical detail not mentioned in the client request.');
  const question =
    obj.question ||
    obj.clarification ||
    obj.clarifyingQuestion ||
    obj.suggestedQuestion ||
    (pillar === 'confirmed' ? undefined : `Could you clarify "${title}"?`);

  const GENERIC_LABELS = new Set([
    'missing decision',
    'missing detail',
    'ambiguity',
    'requirement',
    'clarification',
    'unclear',
    'missing',
    'confirmed',
    'other',
    'general',
  ]);

  function inferTopic(text, fallback) {
    const s = String(text || '');
    if (/\b(deadline|timeline|launch date|delivery|schedule|milestone|days|weeks|months|duration|time\s?frame|when)\b/i.test(s)) return 'Timeline & Deadline';
    if (/\b(budget|cost|price|pricing|fee|lump\s?sum|payment terms|currency|quote|spend|invest)\b/i.test(s)) return 'Budget';
    if (/\b(stripe|razorpay|upi|paypal|gateway|checkout|refund|billing|subscription|invoice|tax|gst)\b/i.test(s)) return 'Payments & Tax';
    if (/\b(login|sign\s?up|auth|oauth|sso|otp|2fa|password|verification)\b/i.test(s)) return 'Authentication';
    if (/\b(role|roles|permission|rbac|admin|access control|volunteer|staff|tenant)\b/i.test(s)) return 'User Roles & Permissions';
    if (/\b(figma|design|wireframe|brand|logo|ui\/ux|theme|color|aesthetic|mockup|copywriting|asset)\b/i.test(s)) return 'Design & Brand Assets';
    if (/\b(host|hosting|domain|deploy|deployment|aws|vercel|server|cloud|database|postgres|storage|maintenance|support|sla)\b/i.test(s)) return 'Hosting & Deployment';
    if (/\b(security|encrypt|compliance|gdpr|soc\s?2|privacy|audit)\b/i.test(s)) return 'Security & Compliance';
    if (/\b(slack|notion|whatsapp|api|webhook|integrat|sync|third[- ]party|analytics|crm)\b/i.test(s)) return 'Integrations';
    if (/\b(speed|fast|performance|lighthouse|latency|load|traffic|concurrent|scale|users|sku|volume)\b/i.test(s)) return 'Scale & Performance';
    if (/\b(shipping|delivery zone|carrier|warehouse|inventory|variant)\b/i.test(s)) return 'Shipping & Catalog';
    if (/\b(mobile|ios|android|responsive|browser|offline|platform|device|web app)\b/i.test(s)) return 'Platform & Devices';
    if (/\b(notification|push|email|sms|alert|reminder)\b/i.test(s)) return 'Notifications';
    if (/\b(content|cms|upload|file type|size limit|version|video|media)\b/i.test(s)) return 'Content & File Specs';
    if (/\b(scope|mvp|phase|priority|optional|nice to have)\b/i.test(s)) return 'MVP Scope';
    return fallback;
  }

  const rawCategory = obj.category || obj.type || obj.area || '';
  const isGenericCat = !rawCategory || GENERIC_LABELS.has(String(rawCategory).trim().toLowerCase());
  const specificCategory = isGenericCat
    ? inferTopic(`${title} ${detail} ${question || ''}`, defaultCategory)
    : String(rawCategory);

  return {
    id: obj.id || `${pillar[0]}-${index + 1}`,
    pillar,
    category: specificCategory,
    title: String(title),
    citation: typeof citation === 'string' && citation.trim() ? citation.trim() : null,
    detail: String(detail),
    ...(question ? { question: String(question) } : {}),
  };
}

/**
 * Rebuilds the exact backend `analysis` object contract for PATCH /api/briefs/:id
 */
export function buildAnalysisPayload(brief) {
  const items = Array.isArray(brief?.items) ? brief.items : [];
  const requirements = items
    .filter((i) => i.pillar === 'confirmed')
    .map((i) => ({
      title: i.title,
      category: i.category,
      citation: i.citation || null,
      detail: i.detail,
    }));
  const ambiguities = items
    .filter((i) => i.pillar === 'unclear')
    .map((i) => ({
      title: i.title,
      category: i.category,
      citation: i.citation || null,
      detail: i.detail,
      ...(i.question ? { question: i.question } : {}),
    }));
  const missingDecisions = items
    .filter((i) => i.pillar === 'missing')
    .map((i) => ({
      title: i.title,
      category: i.category,
      citation: i.citation || null,
      detail: i.detail,
      ...(i.question ? { question: i.question } : {}),
    }));

  const stats = countPillars(items);
  const existingBriefObj =
    brief?.structuredBrief && typeof brief.structuredBrief === 'object' && !Array.isArray(brief.structuredBrief)
      ? brief.structuredBrief
      : {
          overview: brief?.aiSummary || '',
          objectives: [],
          confirmedScope: [],
          unresolvedFields: [],
        };

  return {
    brief: existingBriefObj,
    summary: brief?.aiSummary || '',
    checklist: Array.isArray(brief?.checklist) ? brief.checklist : [],
    questions: Array.isArray(brief?.questions) ? brief.questions : [],
    statistics: {
      confirmed: stats.confirmed,
      unclear: stats.unclear,
      missing: stats.missing,
    },
    requirements,
    ambiguities,
    missingDecisions,
  };
}

/**
 * Normalizes a saved brief record returned from GET/PATCH /api/briefs/:id
 */
export function normalizeSavedBrief(serverBrief) {
  const raw = serverBrief?.data || serverBrief || {};
  const analysis = raw.analysis && typeof raw.analysis === 'object' ? raw.analysis : {};
  const reqs = Array.isArray(analysis.requirements) ? analysis.requirements : [];
  const ambs = Array.isArray(analysis.ambiguities) ? analysis.ambiguities : [];
  const missing = Array.isArray(analysis.missingDecisions) ? analysis.missingDecisions : [];

  const items = [
    ...reqs.map((entry, idx) => normalizePillarEntry(entry, 'confirmed', idx, 'Requirement')),
    ...ambs.map((entry, idx) => normalizePillarEntry(entry, 'unclear', idx, 'Ambiguity')),
    ...missing.map((entry, idx) => normalizePillarEntry(entry, 'missing', idx, 'Missing Decision')),
  ];

  const computed = countPillars(items);
  const stats =
    analysis.statistics && typeof analysis.statistics === 'object'
      ? {
          confirmed: Number.isFinite(Number(analysis.statistics.confirmed))
            ? Number(analysis.statistics.confirmed)
            : computed.confirmed,
          unclear: Number.isFinite(Number(analysis.statistics.unclear))
            ? Number(analysis.statistics.unclear)
            : computed.unclear,
          missing: Number.isFinite(Number(analysis.statistics.missing))
            ? Number(analysis.statistics.missing)
            : computed.missing,
        }
      : computed;

  const originalRequest = raw.originalRequest ?? raw.rawText ?? '';
  const now = new Date().toISOString();

  const aiSummary =
    (typeof raw.summary === 'string' && raw.summary.trim()) ||
    (typeof analysis.summary === 'string' && analysis.summary.trim()) ||
    `Parsed ${stats.confirmed} confirmed, ${stats.unclear} unclear, and ${stats.missing} missing item(s) with zero assumptions.`;

  const statsFromTopOrAnalysis =
    raw.statistics && typeof raw.statistics === 'object'
      ? {
          confirmed: Number.isFinite(Number(raw.statistics.confirmed))
            ? Number(raw.statistics.confirmed)
            : stats.confirmed,
          unclear: Number.isFinite(Number(raw.statistics.unclear))
            ? Number(raw.statistics.unclear)
            : stats.unclear,
          missing: Number.isFinite(Number(raw.statistics.missing))
            ? Number(raw.statistics.missing)
            : stats.missing,
        }
      : stats;

  return {
    id: raw.id || `brief-${Date.now()}`,
    title: raw.projectTitle || raw.title || deriveTitle(originalRequest),
    clientName: raw.clientName ?? 'Client Contact',
    status: raw.status || 'active',
    createdAt: raw.createdAt || now,
    updatedAt: raw.updatedAt || now,
    tone: raw.tone || 'professional',
    length: raw.length || 'standard',
    rawText: originalRequest,
    draftEmail: typeof raw.draftEmail === 'string' ? raw.draftEmail : null,
    aiSummary,
    statistics: statsFromTopOrAnalysis,
    items,
    checklist: Array.isArray(analysis.checklist) ? analysis.checklist : [],
    questions: Array.isArray(analysis.questions) ? analysis.questions : [],
    structuredBrief:
      analysis.brief && typeof analysis.brief === 'object' && !Array.isArray(analysis.brief)
        ? analysis.brief
        : null,
    isSaved: true,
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

  const rawQuestions = Array.isArray(data.questions) ? data.questions : [];
  const checklist = Array.isArray(data.checklist) ? data.checklist : [];
  const structuredBrief =
    data.brief && typeof data.brief === 'object' && !Array.isArray(data.brief)
      ? data.brief
      : null;

  const computed = countPillars(items);
  const stats =
    data.statistics && typeof data.statistics === 'object'
      ? {
          confirmed: Number.isFinite(Number(data.statistics.confirmed))
            ? Number(data.statistics.confirmed)
            : computed.confirmed,
          unclear: Number.isFinite(Number(data.statistics.unclear))
            ? Number(data.statistics.unclear)
            : computed.unclear,
          missing: Number.isFinite(Number(data.statistics.missing))
            ? Number(data.statistics.missing)
            : computed.missing,
        }
      : computed;

  const resolvedTitle =
    (title || '').trim() || structuredBrief?.projectTitle || structuredBrief?.title || deriveTitle(rawText);
  const resolvedClient = (clientName || '').trim() || structuredBrief?.clientName || 'Client Contact';
  const aiSummary =
    (typeof data.summary === 'string' && data.summary.trim()) ||
    `Parsed ${stats.confirmed} confirmed, ${stats.unclear} unclear, and ${stats.missing} missing item(s) with zero assumptions.`;

  const now = new Date().toISOString();
  const returnedId = !isGuest && isUuid(data.id) ? data.id : `${isGuest ? 'guest' : 'brief'}-${Date.now()}`;

  return {
    id: returnedId,
    title: resolvedTitle,
    clientName: resolvedClient,
    status: 'active',
    createdAt: now,
    updatedAt: now,
    tone,
    length,
    rawText: rawText.trim(),
    draftEmail: typeof data.draftEmail === 'string' ? data.draftEmail : null,
    aiSummary,
    statistics: stats,
    items,
    checklist,
    questions: rawQuestions,
    structuredBrief,
    isSaved: false,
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
    const localBriefs = loadStoredBriefs();

    if (settings.mode === 'live' && getStoredToken()) {
      try {
        const res = await request('/briefs');
        const list = Array.isArray(res)
          ? res
          : Array.isArray(res.data)
          ? res.data
          : Array.isArray(res.data?.briefs)
          ? res.data.briefs
          : Array.isArray(res.briefs)
          ? res.briefs
          : null;
        if (list) {
          const serverBriefs = list.map(normalizeSavedBrief);
          const serverIds = new Set(serverBriefs.map((b) => b.id));
          // Merge locally-saved briefs not yet returned by backend so Save -> History never disappears
          const merged = [
            ...serverBriefs,
            ...localBriefs.filter((b) => b && !serverIds.has(b.id) && b.isSaved !== false),
          ].sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));
          saveStoredBriefs(merged);
          return merged;
        }
      } catch {
        // Keep local history if GET /api/briefs fails or returns 401/404
      }
    }
    return localBriefs;
  },

  /**
   * GET /api/briefs/:id (JWT required)
   */
  async getBriefById(id) {
    const settings = loadSettings();
    if (settings.mode === 'live' && getStoredToken() && isUuid(id)) {
      const res = await request(`/briefs/${id}`);
      return normalizeSavedBrief(res);
    }
    return loadStoredBriefs().find((b) => b.id === id) || null;
  },

  /**
   * POST /api/ai/analyze (public endpoint — NEVER auto-saves!)
   * Returns an unsaved analysis object; user must explicitly click "Save Brief".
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

      return normalizeAiAnalysisResponse(
        res,
        { rawText, title: requestBody.projectTitle, clientName: requestBody.clientName, tone, length },
        isGuest
      );
    }

    // Demo Mode (local zero-assumption engine — also does NOT auto-save!)
    await new Promise((r) => setTimeout(r, isGuest ? 900 : 1100));
    const brief = analyzeBriefLocally({ rawText, title, clientName, tone, length });
    return {
      ...brief,
      id: isGuest ? `guest-${Date.now()}` : `draft-${Date.now()}`,
      isSaved: false,
      ...(isGuest ? { ephemeral: true } : {}),
    };
  },

  /**
   * Explicit Save Brief action (separate from Analyze).
   * Calls POST /api/briefs with JWT when in Live Mode; falls back to localStorage
   * in Demo Mode or if POST /api/briefs is not deployed yet.
   */
  async saveBrief(brief, { draftEmail } = {}) {
    const settings = loadSettings();
    const emailToSave =
      typeof draftEmail === 'string' && draftEmail.trim()
        ? draftEmail
        : typeof brief.draftEmail === 'string' && brief.draftEmail.trim()
        ? brief.draftEmail
        : null;

    if (settings.mode === 'live' && getStoredToken()) {
      const payload = {
        projectTitle: (brief.title || '').trim() || deriveTitle(brief.rawText || ''),
        clientName: (brief.clientName || '').trim() || null,
        originalRequest: (brief.rawText || '').trim(),
        analysis: buildAnalysisPayload(brief),
        draftEmail: emailToSave,
      };
      try {
        const res = await request('/briefs/save-brief', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        const serverRow = res?.data || res || {};
        // Backend returns { id, projectTitle, clientName, status, createdAt } — preserve full analysis locally too
        const saved = {
          ...brief,
          id: serverRow.id || brief.id,
          title: serverRow.projectTitle || payload.projectTitle,
          clientName: serverRow.clientName ?? payload.clientName ?? 'Client Contact',
          status: serverRow.status || 'active',
          createdAt: serverRow.createdAt || brief.createdAt || new Date().toISOString(),
          updatedAt: serverRow.updatedAt || serverRow.createdAt || new Date().toISOString(),
          draftEmail: emailToSave,
          isSaved: true,
        };
        const existing = loadStoredBriefs();
        saveStoredBriefs([saved, ...existing.filter((b) => b.id !== saved.id)]);
        return saved;
      } catch (err) {
        // Surface real auth/validation/server errors; fall back locally only if route doesn't exist (404)
        if (err.status && err.status !== 404) {
          throw err;
        }
      }
    }

    const now = new Date().toISOString();
    const saved = {
      ...brief,
      id: brief.id && !brief.id.startsWith('draft-') ? brief.id : `brief-${Date.now()}`,
      draftEmail: emailToSave,
      status: brief.status || 'active',
      createdAt: brief.createdAt || now,
      updatedAt: now,
      isSaved: true,
    };
    const existing = loadStoredBriefs();
    saveStoredBriefs([saved, ...existing.filter((b) => b.id !== saved.id)]);
    return saved;
  },

  /**
   * PATCH /api/briefs/:id (JWT required — authenticated users only)
   * Accepts exact backend contract fields:
   *   { projectTitle?, clientName?, originalRequest?, analysis?, draftEmail? }
   * Returns updated normalized brief from response.data without triggering Gemini.
   */
  async updateBrief(id, patch, { isGuest = false } = {}) {
    if (isGuest) return null;
    const settings = loadSettings();

    // Only call remote PATCH for real backend UUIDs in Live Mode
    if (settings.mode === 'live' && getStoredToken() && isUuid(id)) {
      const payload = {};
      if (patch.projectTitle !== undefined) payload.projectTitle = patch.projectTitle;
      if (patch.clientName !== undefined) payload.clientName = patch.clientName;
      if (patch.originalRequest !== undefined) payload.originalRequest = patch.originalRequest;
      if (patch.analysis !== undefined) payload.analysis = patch.analysis;
      if (patch.draftEmail !== undefined) payload.draftEmail = patch.draftEmail;

      if (Object.keys(payload).length > 0) {
        const res = await request(`/briefs/${id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        const updatedBrief = normalizeSavedBrief(res);
        const existing = loadStoredBriefs();
        const next = existing.some((b) => b.id === id)
          ? existing.map((b) => (b.id === id ? updatedBrief : b))
          : [updatedBrief, ...existing];
        saveStoredBriefs(next);
        return updatedBrief;
      }
    }

    // Local / non-UUID brief update (preserves edit experience in Demo Mode or unsynced briefs)
    const existing = loadStoredBriefs();
    const updated = existing.map((b) => {
      if (b.id !== id) return b;
      const merged = {
        ...b,
        ...(patch.title !== undefined ? { title: patch.title } : {}),
        ...(patch.projectTitle !== undefined ? { title: patch.projectTitle } : {}),
        ...(patch.clientName !== undefined ? { clientName: patch.clientName ?? '' } : {}),
        ...(patch.rawText !== undefined ? { rawText: patch.rawText } : {}),
        ...(patch.originalRequest !== undefined ? { rawText: patch.originalRequest } : {}),
        ...(patch.draftEmail !== undefined ? { draftEmail: patch.draftEmail } : {}),
        ...(patch.status !== undefined ? { status: patch.status } : {}),
        ...(patch.tone !== undefined ? { tone: patch.tone } : {}),
        ...(patch.length !== undefined ? { length: patch.length } : {}),
        ...(patch.aiSummary !== undefined ? { aiSummary: patch.aiSummary } : {}),
        ...(patch.items !== undefined ? { items: patch.items } : {}),
        ...(patch.checklist !== undefined ? { checklist: patch.checklist } : {}),
        ...(patch.questions !== undefined ? { questions: patch.questions } : {}),
        ...(patch.structuredBrief !== undefined ? { structuredBrief: patch.structuredBrief } : {}),
        ...(patch.statistics !== undefined ? { statistics: patch.statistics } : {}),
        updatedAt: new Date().toISOString(),
      };
      if (patch.analysis) {
        const norm = normalizeSavedBrief({
          ...merged,
          projectTitle: merged.title,
          originalRequest: merged.rawText,
          analysis: patch.analysis,
        });
        return norm;
      }
      return merged;
    });
    saveStoredBriefs(updated);
    return updated.find((b) => b.id === id) || null;
  },

  async deleteBrief(id, { isGuest = false } = {}) {
    if (isGuest) return [];
    const settings = loadSettings();
    if (settings.mode === 'live' && getStoredToken() && isUuid(id)) {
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
    return generateEmailDraft(brief, options);
  },
};
