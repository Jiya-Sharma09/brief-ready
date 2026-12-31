import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  HelpCircle,
  Lightbulb,
  ListChecks,
  LogIn,
  Mail,
  Quote,
  RefreshCw,
  Trash2,
  XCircle,
} from 'lucide-react';
import { LENGTH_OPTIONS, TONE_MODES } from '../data/seedData';
import { countPillars, generateEmailDraft } from '../services/mockEngine';

const PILLAR_META = {
  confirmed: {
    label: 'Confirmed',
    icon: CheckCircle2,
    bg: 'var(--br-confirmed-bg)',
    border: 'var(--br-confirmed-border)',
    badge: 'var(--br-confirmed-badge)',
    text: 'var(--br-confirmed-text)',
    mark: 'var(--br-confirmed-mark)',
  },
  unclear: {
    label: 'Unclear',
    icon: HelpCircle,
    bg: 'var(--br-unclear-bg)',
    border: 'var(--br-unclear-border)',
    badge: 'var(--br-unclear-badge)',
    text: 'var(--br-unclear-text)',
    mark: 'var(--br-unclear-mark)',
  },
  missing: {
    label: 'Missing',
    icon: XCircle,
    bg: 'var(--br-missing-bg)',
    border: 'var(--br-missing-border)',
    badge: 'var(--br-missing-badge)',
    text: 'var(--br-missing-text)',
    mark: 'var(--br-missing-mark)',
  },
};

function renderHighlightedText(rawText, items, showHighlights, activeItemId, onSelectItem) {
  if (!showHighlights) {
    return <span>{rawText}</span>;
  }

  // Locate non-overlapping verbatim citation ranges inside rawText
  const lowerText = rawText.toLowerCase();
  const candidates = items
    .filter((i) => i.citation && i.citation.trim().length > 2)
    .map((item) => {
      const idx = lowerText.indexOf(item.citation.toLowerCase());
      if (idx === -1) return null;
      return { start: idx, end: idx + item.citation.length, item };
    })
    .filter(Boolean)
    .sort((a, b) => a.start - b.start || b.end - b.start - (a.end - a.start));

  const ranges = [];
  let cursorEnd = -1;
  for (const c of candidates) {
    if (c.start >= cursorEnd) {
      ranges.push(c);
      cursorEnd = c.end;
    }
  }

  if (ranges.length === 0) return <span>{rawText}</span>;

  const nodes = [];
  let pos = 0;
  for (const range of ranges) {
    if (range.start > pos) {
      nodes.push(<span key={`t-${pos}`}>{rawText.slice(pos, range.start)}</span>);
    }
    const meta = PILLAR_META[range.item.pillar] || PILLAR_META.confirmed;
    const isActive = activeItemId === range.item.id;
    nodes.push(
      <mark
        key={`m-${range.item.id}`}
        data-citation-id={range.item.id}
        onClick={() => onSelectItem(range.item.id, range.item.pillar)}
        title={`${meta.label}: ${range.item.title}`}
        className={`rounded-md px-1 py-0.5 cursor-pointer transition-all ${
          isActive ? 'ring-2 ring-[var(--br-primary)] animate-spotlight font-semibold' : 'hover:brightness-95'
        }`}
        style={{
          backgroundColor: meta.mark,
          color: 'var(--br-text)',
          borderBottom: `2px solid ${meta.badge}`,
        }}
      >
        {rawText.slice(range.start, range.end)}
      </mark>
    );
    pos = range.end;
  }
  if (pos < rawText.length) {
    nodes.push(<span key={`t-end`}>{rawText.slice(pos)}</span>);
  }
  return nodes;
}

export function SplitWorkspace({
  brief,
  initialFilter = 'all',
  isGuest = false,
  onOpenAuth,
  onForgetGuestBrief,
  onBack,
  onUpdateBrief,
  onDeleteBrief,
  onToast,
}) {
  const [pillarFilter, setPillarFilter] = useState(initialFilter);
  const [rightTab, setRightTab] = useState('pillars'); // 'pillars' | 'email'
  const [showHighlights, setShowHighlights] = useState(true);
  const [activeItemId, setActiveItemId] = useState(null);
  const [tone, setTone] = useState(brief?.tone || 'professional');
  const [length, setLength] = useState(brief?.length || 'standard');
  const [includedIds, setIncludedIds] = useState(() =>
    (brief?.items || []).filter((i) => i.pillar !== 'confirmed').map((i) => i.id)
  );
  const [draftSubject, setDraftSubject] = useState('');
  const [draftBody, setDraftBody] = useState('');
  const [copiedKey, setCopiedKey] = useState(null);
  const [userEditedDraft, setUserEditedDraft] = useState(false);

  const sourcePaneRef = useRef(null);

  useEffect(() => {
    setPillarFilter(initialFilter);
  }, [initialFilter, brief?.id]);

  useEffect(() => {
    if (!brief) return;
    setTone(brief.tone || 'professional');
    setLength(brief.length || 'standard');
    const openIds = brief.items.filter((i) => i.pillar !== 'confirmed').map((i) => i.id);
    setIncludedIds(openIds);
    const nextDraft = generateEmailDraft(brief, {
      tone: brief.tone || 'professional',
      length: brief.length || 'standard',
      includedIds: openIds,
    });
    setDraftSubject(nextDraft.subject);
    setDraftBody(nextDraft.body);
    setUserEditedDraft(false);
    setActiveItemId(null);
  }, [brief?.id]);

  const counts = useMemo(() => {
    const computed = countPillars(brief?.items || []);
    if (brief?.statistics && typeof brief.statistics === 'object') {
      return {
        confirmed: Number.isFinite(Number(brief.statistics.confirmed)) ? Number(brief.statistics.confirmed) : computed.confirmed,
        unclear: Number.isFinite(Number(brief.statistics.unclear)) ? Number(brief.statistics.unclear) : computed.unclear,
        missing: Number.isFinite(Number(brief.statistics.missing)) ? Number(brief.statistics.missing) : computed.missing,
      };
    }
    return computed;
  }, [brief?.items, brief?.statistics]);

  const hasChecklistOrQuestions =
    (Array.isArray(brief?.checklist) && brief.checklist.length > 0) ||
    (Array.isArray(brief?.questions) && brief.questions.length > 0) ||
    (brief?.structuredBrief && Object.keys(brief.structuredBrief).length > 0);

  const openItems = useMemo(
    () => (brief?.items || []).filter((i) => i.pillar !== 'confirmed'),
    [brief?.items]
  );

  const filteredItems = useMemo(() => {
    if (!brief) return [];
    if (pillarFilter === 'all') return brief.items;
    return brief.items.filter((i) => i.pillar === pillarFilter);
  }, [brief, pillarFilter]);

  if (!brief) {
    return (
      <div className="br-card rounded-[26px] p-12 text-center">
        <p className="text-sm text-[var(--br-text-secondary)]">Select a project brief to inspect its analysis.</p>
        <button
          type="button"
          onClick={onBack}
          className="mt-4 px-5 py-2 rounded-full text-xs font-semibold br-btn-secondary cursor-pointer"
        >
          Back to Dashboard
        </button>
      </div>
    );
  }

  const regenerateDraft = (nextTone = tone, nextLength = length, nextIncluded = includedIds, notify = false) => {
    const generated = generateEmailDraft(brief, {
      tone: nextTone,
      length: nextLength,
      includedIds: nextIncluded,
    });
    setDraftSubject(generated.subject);
    setDraftBody(generated.body);
    setUserEditedDraft(false);
    onUpdateBrief?.(brief.id, { tone: nextTone, length: nextLength });
    if (notify) onToast?.(`Updated draft (${nextTone}, ${nextLength})`, 'success');
  };

  const handleToneChange = (nextTone) => {
    setTone(nextTone);
    regenerateDraft(nextTone, length, includedIds, false);
  };

  const handleLengthChange = (nextLength) => {
    setLength(nextLength);
    regenerateDraft(tone, nextLength, includedIds, false);
  };

  const toggleIncludedQuestion = (itemId) => {
    const next = includedIds.includes(itemId)
      ? includedIds.filter((id) => id !== itemId)
      : [...includedIds, itemId];
    setIncludedIds(next);
    regenerateDraft(tone, length, next, false);
  };

  const jumpToCitation = (item) => {
    setActiveItemId(item.id);
    if (!item.citation) return;
    if (!showHighlights) setShowHighlights(true);
    setTimeout(() => {
      const el = sourcePaneRef.current?.querySelector(`[data-citation-id="${item.id}"]`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 40);
  };

  const handleSourceMarkClick = (itemId, pillar) => {
    setActiveItemId(itemId);
    setRightTab('pillars');
    if (pillarFilter !== 'all' && pillarFilter !== pillar) {
      setPillarFilter('all');
    }
  };

  const copyText = async (text, key, label) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      onToast?.(label, 'success');
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      onToast?.('Clipboard permission denied — copy manually.', 'error');
    }
  };

  const openInMailClient = () => {
    const mailto = `mailto:?subject=${encodeURIComponent(draftSubject)}&body=${encodeURIComponent(draftBody)}`;
    window.open(mailto, '_blank');
  };

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Top Workspace Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="mt-0.5 p-2 rounded-xl br-card text-[var(--br-text-secondary)] hover:text-[var(--br-primary)] transition cursor-pointer shrink-0"
            aria-label="Back"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[var(--br-text)] truncate">
                {brief.title}
              </h1>
              <span
                className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${
                  isGuest
                    ? 'bg-[var(--br-unclear-bg)] border-[var(--br-unclear-border)] text-[var(--br-unclear-text)]'
                    : brief.status === 'archived'
                    ? 'bg-[var(--br-surface-soft)] border-[var(--br-border)] text-[var(--br-text-muted)]'
                    : 'bg-[var(--br-confirmed-bg)] border-[var(--br-confirmed-border)] text-[var(--br-confirmed-text)]'
                }`}
              >
                {isGuest ? 'Temporary · Not Saved' : brief.status}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[var(--br-text-muted)] mt-0.5">
              Client: <span className="font-semibold text-[var(--br-text-secondary)]">{brief.clientName}</span>
              {' • '}
              Analyzed {new Date(brief.updatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isGuest ? (
            <>
              <button
                type="button"
                onClick={onForgetGuestBrief}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold br-btn-secondary cursor-pointer"
                title="Clear this temporary analysis from memory"
              >
                <Trash2 className="w-3.5 h-3.5" /> Clear & Forget
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth?.('signup')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold br-btn-secondary cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5 text-[var(--br-primary)]" /> Sign In to Save
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  const nextStatus = brief.status === 'archived' ? 'active' : 'archived';
                  onUpdateBrief?.(brief.id, { status: nextStatus });
                  onToast?.(
                    nextStatus === 'archived' ? 'Brief archived' : 'Brief restored to active',
                    'info'
                  );
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold br-btn-secondary cursor-pointer"
              >
                {brief.status === 'archived' ? (
                  <>
                    <ArchiveRestore className="w-3.5 h-3.5" /> Restore
                  </>
                ) : (
                  <>
                    <Archive className="w-3.5 h-3.5" /> Archive
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => onDeleteBrief?.(brief.id)}
                className="p-2 rounded-full br-btn-secondary text-[var(--br-missing-badge)] hover:bg-[var(--br-missing-bg)] cursor-pointer"
                title="Delete brief"
                aria-label="Delete brief"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setRightTab('email')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold br-btn-primary cursor-pointer"
          >
            <Mail className="w-3.5 h-3.5" /> Draft Reply
          </button>
        </div>
      </div>

      {/* Signature Project Analysis Summary Strip (Reference 2 highlight!) */}
      <div className="rounded-[24px] p-4 sm:p-5 br-card-elevated space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {(['confirmed', 'unclear', 'missing']).map((pillar) => {
            const meta = PILLAR_META[pillar];
            const Icon = meta.icon;
            const selected = rightTab === 'pillars' && pillarFilter === pillar;
            return (
              <button
                key={pillar}
                type="button"
                onClick={() => {
                  setRightTab('pillars');
                  setPillarFilter((prev) => (prev === pillar ? 'all' : pillar));
                }}
                className={`text-left rounded-2xl px-4 py-3.5 border transition cursor-pointer flex items-center justify-between gap-3 ${
                  selected ? 'ring-2 ring-[var(--br-primary)] scale-[1.01]' : 'hover:scale-[1.005]'
                }`}
                style={{ backgroundColor: meta.bg, borderColor: meta.border }}
              >
                <div className="flex items-center gap-3">
                  <span
                    className="w-10 h-10 rounded-full flex items-center justify-center text-white shrink-0 shadow-sm"
                    style={{ backgroundColor: meta.badge }}
                  >
                    <Icon className="w-5 h-5" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold opacity-85" style={{ color: meta.text }}>
                      {meta.label}
                    </p>
                    <p
                      className="font-display text-2xl font-extrabold leading-tight"
                      style={{ color: meta.text }}
                    >
                      {counts[pillar]}
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-semibold opacity-75" style={{ color: meta.text }}>
                  {selected ? 'Filtered' : 'Filter'}
                </span>
              </button>
            );
          })}
        </div>

        {/* AI Summary bar */}
        <div className="rounded-2xl px-4 py-3 bg-[var(--br-bg-elevated)] border border-[var(--br-border)] flex items-start gap-3">
          <span className="w-8 h-8 rounded-xl flex items-center justify-center bg-[var(--br-unclear-bg)] text-[var(--br-unclear-badge)] shrink-0 mt-0.5">
            <Lightbulb className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--br-text-muted)]">
              AI Summary • Zero-Assumption Extraction
            </p>
            <p className="text-xs sm:text-sm text-[var(--br-text-secondary)] leading-relaxed mt-0.5">
              {brief.aiSummary}
            </p>
          </div>
        </div>
      </div>

      {/* SPLIT-SCREEN WORKSPACE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT PANE: Original Client Request with Live Citation Highlights */}
        <section className="lg:col-span-5 rounded-[24px] br-card flex flex-col lg:sticky lg:top-24 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[var(--br-border)] flex items-center justify-between gap-2 bg-[var(--br-bg-elevated)]">
            <div>
              <h2 className="font-display text-sm font-bold text-[var(--br-text)]">
                Original Client Request
              </h2>
              <p className="text-[11px] text-[var(--br-text-muted)]">
                Click any highlight to inspect its analysis card
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowHighlights((v) => !v)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-semibold br-btn-secondary cursor-pointer"
                title={showHighlights ? 'Hide phrase highlights' : 'Show phrase highlights'}
              >
                {showHighlights ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                {showHighlights ? 'Hide' : 'Show'}
              </button>
              <button
                type="button"
                onClick={() => copyText(brief.rawText, 'raw', 'Original text copied!')}
                className="p-1.5 rounded-full br-btn-secondary cursor-pointer"
                title="Copy raw request"
                aria-label="Copy raw request"
              >
                {copiedKey === 'raw' ? (
                  <Check className="w-3.5 h-3.5 text-[var(--br-confirmed-badge)]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>

          <div
            ref={sourcePaneRef}
            className="p-5 text-sm sm:text-[15px] leading-[1.8] text-[var(--br-text)] whitespace-pre-wrap max-h-[540px] overflow-y-auto"
          >
            {renderHighlightedText(
              brief.rawText,
              brief.items,
              showHighlights,
              activeItemId,
              handleSourceMarkClick
            )}
          </div>

          {/* Citation Legend */}
          <div className="px-5 py-3 border-t border-[var(--br-border)] bg-[var(--br-bg-elevated)] flex flex-wrap items-center gap-3 text-[11px] text-[var(--br-text-secondary)]">
            <span className="inline-flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-sm"
                style={{ backgroundColor: 'var(--br-confirmed-badge)' }}
              />
              Confirmed citation
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-sm"
                style={{ backgroundColor: 'var(--br-unclear-badge)' }}
              />
              Unclear phrase
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-sm"
                style={{ backgroundColor: 'var(--br-missing-badge)' }}
              />
              Missing (absent from text)
            </span>
          </div>
        </section>

        {/* RIGHT PANE: Analysis Pillars & Interactive Email Draft */}
        <section className="lg:col-span-7 rounded-[24px] br-card overflow-hidden">
          {/* Right pane tab bar */}
          <div className="px-4 sm:px-5 py-3 border-b border-[var(--br-border)] bg-[var(--br-bg-elevated)] flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex p-1 rounded-full bg-[var(--br-surface-soft)] border border-[var(--br-border)]">
              <button
                type="button"
                onClick={() => setRightTab('pillars')}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                  rightTab === 'pillars'
                    ? 'br-btn-primary text-[#fffaf4]'
                    : 'text-[var(--br-text-secondary)] hover:text-[var(--br-text)]'
                }`}
              >
                Analysis Pillars ({brief.items.length})
              </button>
              <button
                type="button"
                onClick={() => setRightTab('email')}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer inline-flex items-center gap-1.5 ${
                  rightTab === 'email'
                    ? 'br-btn-primary text-[#fffaf4]'
                    : 'text-[var(--br-text-secondary)] hover:text-[var(--br-text)]'
                }`}
              >
                <Mail className="w-3.5 h-3.5" /> Email Draft
              </button>
              {hasChecklistOrQuestions && (
                <button
                  type="button"
                  onClick={() => setRightTab('extras')}
                  className={`px-4 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer inline-flex items-center gap-1.5 ${
                    rightTab === 'extras'
                      ? 'br-btn-primary text-[#fffaf4]'
                      : 'text-[var(--br-text-secondary)] hover:text-[var(--br-text)]'
                  }`}
                >
                  <ListChecks className="w-3.5 h-3.5" /> Brief & Checklist
                </button>
              )}
            </div>

            {rightTab === 'pillars' && (
              <div className="inline-flex items-center gap-1 flex-wrap">
                {['all', 'confirmed', 'unclear', 'missing'].map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setPillarFilter(key)}
                    className={`px-3 py-1 rounded-full text-[11px] font-semibold capitalize transition cursor-pointer ${
                      pillarFilter === key
                        ? 'bg-[var(--br-primary-soft)] text-[var(--br-primary)] border border-[var(--br-border-strong)]'
                        : 'text-[var(--br-text-muted)] hover:text-[var(--br-text)] border border-transparent'
                    }`}
                  >
                    {key}
                  </button>
                ))}
              </div>
            )}
          </div>

          {rightTab === 'pillars' ? (
            <div className="p-4 sm:p-5 space-y-3 max-h-[640px] overflow-y-auto">
              {filteredItems.map((item) => {
                const meta = PILLAR_META[item.pillar] || PILLAR_META.confirmed;
                const Icon = meta.icon;
                const isActive = activeItemId === item.id;
                return (
                  <article
                    key={item.id}
                    onClick={() => jumpToCitation(item)}
                    className={`rounded-2xl p-4 border transition cursor-pointer ${
                      isActive
                        ? 'ring-2 ring-[var(--br-primary)] shadow-md'
                        : 'hover:shadow-sm'
                    }`}
                    style={{
                      backgroundColor: 'var(--br-surface)',
                      borderColor: isActive ? meta.badge : meta.border,
                    }}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <span
                          className="w-8 h-8 rounded-full flex items-center justify-center text-white shrink-0 mt-0.5"
                          style={{ backgroundColor: meta.badge }}
                        >
                          <Icon className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full"
                              style={{ backgroundColor: meta.bg, color: meta.text }}
                            >
                              {meta.label}
                            </span>
                            <span className="text-[11px] font-semibold text-[var(--br-text-muted)]">
                              {item.category}
                            </span>
                          </div>
                          <h3 className="font-display text-sm sm:text-[15px] font-bold text-[var(--br-text)] mt-1">
                            {item.title}
                          </h3>
                        </div>
                      </div>
                    </div>

                    <p className="text-xs sm:text-sm text-[var(--br-text-secondary)] mt-2 pl-11 leading-relaxed">
                      {item.detail}
                    </p>

                    {item.citation ? (
                      <div className="mt-2.5 ml-11 flex items-start gap-2 rounded-xl px-3 py-2 text-xs bg-[var(--br-bg-elevated)] border border-[var(--br-border)]">
                        <Quote className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: meta.badge }} />
                        <span className="italic text-[var(--br-text-secondary)]">
                          “{item.citation}”
                        </span>
                      </div>
                    ) : (
                      <div className="mt-2.5 ml-11 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium bg-[var(--br-missing-bg)] text-[var(--br-missing-text)] border border-[var(--br-missing-border)]">
                        No citation — omitted from original client request
                      </div>
                    )}

                    {item.question && (
                      <div className="mt-2.5 ml-11 rounded-xl px-3 py-2 text-xs bg-[var(--br-primary-soft)]/55 border border-[var(--br-border)] text-[var(--br-text)]">
                        <span className="font-bold text-[var(--br-primary)]">Suggested question: </span>
                        {item.question}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          ) : rightTab === 'email' ? (
            <div className="p-4 sm:p-5 space-y-4">
              {/* Tone + Length Controls (mirroring Reference 1!) */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex p-1 rounded-full bg-[var(--br-surface-soft)] border border-[var(--br-border)]">
                  {TONE_MODES.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleToneChange(m.id)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                        tone === m.id
                          ? 'br-btn-primary text-[#fffaf4]'
                          : 'text-[var(--br-text-secondary)] hover:text-[var(--br-text)]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                <div className="inline-flex p-1 rounded-full bg-[var(--br-surface-soft)] border border-[var(--br-border)]">
                  {LENGTH_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleLengthChange(opt.id)}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                        length === opt.id
                          ? 'bg-[var(--br-primary-soft)] text-[var(--br-primary)] border border-[var(--br-border-strong)]'
                          : 'text-[var(--br-text-secondary)] hover:text-[var(--br-text)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Select which open questions to include */}
              {openItems.length > 0 && (
                <div className="rounded-2xl p-3.5 bg-[var(--br-bg-elevated)] border border-[var(--br-border)]">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--br-text-muted)] mb-2">
                    Included Open Points ({includedIds.length}/{openItems.length})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {openItems.map((item) => {
                      const active = includedIds.includes(item.id);
                      const meta = PILLAR_META[item.pillar];
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => toggleIncludedQuestion(item.id)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
                            active
                              ? 'shadow-xs'
                              : 'opacity-50 bg-transparent border-[var(--br-border)] text-[var(--br-text-muted)]'
                          }`}
                          style={
                            active
                              ? { backgroundColor: meta.bg, borderColor: meta.border, color: meta.text }
                              : undefined
                          }
                        >
                          <Check className={`w-3 h-3 ${active ? 'opacity-100' : 'opacity-0'}`} />
                          {item.category}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Subject line */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--br-text-muted)]">
                    Subject Line
                  </label>
                  {userEditedDraft && (
                    <span className="text-[11px] font-semibold text-[var(--br-primary)]">
                      Edited manually
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  value={draftSubject}
                  onChange={(e) => {
                    setDraftSubject(e.target.value);
                    setUserEditedDraft(true);
                  }}
                  className="w-full rounded-2xl px-4 py-2.5 text-sm font-semibold br-input"
                />
              </div>

              {/* Editable Email Body */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--br-text-muted)] mb-1.5">
                  Editable Client Reply
                </label>
                <textarea
                  value={draftBody}
                  onChange={(e) => {
                    setDraftBody(e.target.value);
                    setUserEditedDraft(true);
                  }}
                  rows={12}
                  className="w-full rounded-2xl px-4 py-3.5 text-sm leading-relaxed br-input resize-y font-sans"
                />
              </div>

              {/* Action buttons */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => regenerateDraft(tone, length, includedIds, true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold br-btn-secondary cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Regenerate
                </button>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={openInMailClient}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold br-btn-secondary cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> Open in Mail
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      copyText(
                        `Subject: ${draftSubject}\n\n${draftBody}`,
                        'email',
                        'Email draft copied to clipboard!'
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-xs font-semibold br-btn-primary cursor-pointer"
                  >
                    {copiedKey === 'email' ? (
                      <>
                        <Check className="w-3.5 h-3.5" /> Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" /> Copy Draft
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-4 sm:p-5 space-y-5 max-h-[640px] overflow-y-auto">
              {Array.isArray(brief.checklist) && brief.checklist.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="font-display text-sm font-bold text-[var(--br-text)] flex items-center gap-2">
                    <ListChecks className="w-4 h-4 text-[var(--br-primary)]" /> Discovery Checklist
                  </h3>
                  <ul className="space-y-2">
                    {brief.checklist.map((entry, idx) => {
                      const label =
                        typeof entry === 'string'
                          ? entry
                          : entry?.item || entry?.title || entry?.task || entry?.text || JSON.stringify(entry);
                      return (
                        <li
                          key={`chk-${idx}`}
                          className="flex items-start gap-2.5 rounded-xl px-3.5 py-2.5 bg-[var(--br-bg-elevated)] border border-[var(--br-border)] text-xs sm:text-sm text-[var(--br-text-secondary)]"
                        >
                          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[var(--br-confirmed-badge)]" />
                          <span>{label}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              {Array.isArray(brief.questions) && brief.questions.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="font-display text-sm font-bold text-[var(--br-text)] flex items-center gap-2">
                    <HelpCircle className="w-4 h-4 text-[var(--br-unclear-badge)]" /> Clarifying Questions
                  </h3>
                  <ol className="space-y-2">
                    {brief.questions.map((q, idx) => {
                      const text =
                        typeof q === 'string'
                          ? q
                          : q?.question || q?.text || q?.title || JSON.stringify(q);
                      return (
                        <li
                          key={`q-${idx}`}
                          className="flex items-start gap-2.5 rounded-xl px-3.5 py-2.5 bg-[var(--br-unclear-bg)]/60 border border-[var(--br-unclear-border)] text-xs sm:text-sm text-[var(--br-text)]"
                        >
                          <span className="font-bold text-[var(--br-unclear-text)] shrink-0">
                            {idx + 1}.
                          </span>
                          <span>{text}</span>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              )}

              {brief.structuredBrief && Object.keys(brief.structuredBrief).length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="font-display text-sm font-bold text-[var(--br-text)]">
                    Structured Brief Details
                  </h3>
                  <div className="grid grid-cols-1 gap-2.5">
                    {Object.entries(brief.structuredBrief).map(([key, value]) => (
                      <div
                        key={key}
                        className="rounded-xl px-3.5 py-2.5 bg-[var(--br-bg-elevated)] border border-[var(--br-border)] text-xs"
                      >
                        <p className="font-bold uppercase tracking-wider text-[10px] text-[var(--br-text-muted)] mb-1">
                          {key.replace(/([A-Z])/g, ' $1').replace(/_/g, ' ')}
                        </p>
                        <p className="text-[var(--br-text-secondary)] whitespace-pre-wrap leading-relaxed">
                          {typeof value === 'string'
                            ? value
                            : Array.isArray(value)
                            ? value.map((v) => (typeof v === 'string' ? `• ${v}` : `• ${JSON.stringify(v)}`)).join('\n')
                            : JSON.stringify(value, null, 2)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
