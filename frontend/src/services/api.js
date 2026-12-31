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
    aiSummary:
      (typeof analysis.summary === 'string' && analysis.summary.trim()) ||
      `Parsed ${stats.confirmed} confirmed, ${stats.unclear} unclear, and ${stats.missing} missing item(s) with zero assumptions.`,
    statistics: stats,
    items,
    checklist: Array.isArray(analysis.checklist) ? analysis.checklist : [],
    questions: Array.isArray(analysis.questions) ? analysis.questions : [],
    structuredBrief:
      analysis.brief && typeof analysis.brief === 'object' && !Array.isArray(analysis.brief)
        ? analysis.brief
        : null,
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
