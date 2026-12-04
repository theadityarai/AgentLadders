'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  ClockIcon,
  XIcon,
  EditIcon,
  CheckCircleIcon,
  ShareIcon,
  MessageCircleIcon,
  PhoneIcon,
  WhatsAppIcon,
  IndianRupeeIcon,
  TrashIcon,
  RotateCcwIcon,
  PlusIcon,
  UserIcon,
  SearchIcon,
} from '@/components/icons/NavIcons';
import type { HistoryEntityType, HistoryActionType, HistoryChange } from '@/lib/history';

export type { HistoryEntityType };

export interface HistoryTimelineEvent {
  id: string;
  agencyId: string;
  entityType: HistoryEntityType;
  entityId: string;
  entityTitle?: string;
  action: HistoryActionType;
  title: string;
  description: string;
  actorName: string;
  actorId?: string;
  source?: string;
  changes?: HistoryChange[];
  metadata?: Record<string, string | number | boolean>;
  createdAt: string;
  isLinked?: boolean;
  linkedLabel?: string;
  isSynthesized?: boolean;
}

interface HistoryStats {
  total: number;
  statusMoves: number;
  edits: number;
  shares: number;
  notes: number;
  linkedCount: number;
}

interface RecordHistoryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  entityType: HistoryEntityType;
  entityId: string;
  entityTitle?: string;
  entitySubtitle?: string;
}

const ENTITY_META: Record<
  HistoryEntityType,
  { label: string; emoji: string; accent: string; bg: string; border: string }
> = {
  Deal: { label: 'Deal Pipeline', emoji: '💼', accent: '#047857', bg: '#ecfdf5', border: '#a7f3d0' },
  SiteVisit: { label: 'Site Visit', emoji: '📅', accent: '#1d4ed8', bg: '#eff6ff', border: '#bfdbfe' },
  Property: { label: 'Property Asset', emoji: '🏢', accent: '#0f766e', bg: '#f0fdfa', border: '#99f6e4' },
  Lead: { label: 'Buyer Inquiry', emoji: '🎯', accent: '#6d28d9', bg: '#f5f3ff', border: '#ddd6fe' },
  Document: { label: 'Document Vault', emoji: '📄', accent: '#b45309', bg: '#fffbeb', border: '#fde68a' },
  Invoice: { label: 'Tax Invoice', emoji: '🧾', accent: '#0369a1', bg: '#f0f9ff', border: '#bae6fd' },
  Task: { label: 'Task Item', emoji: '✅', accent: '#4338ca', bg: '#eef2ff', border: '#c7d2fe' },
};

type FilterTab = 'all' | 'status' | 'edits' | 'shares' | 'notes';

function formatRelativeTime(isoString: string): string {
  const ts = new Date(isoString).getTime();
  if (isNaN(ts)) return '';
  const diffSec = Math.round((Date.now() - ts) / 1000);
  if (diffSec < 45) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 86400 * 7) return `${Math.floor(diffSec / 86400)}d ago`;
  return new Date(ts).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function getDateGroupLabel(isoString: string): string {
  const date = new Date(isoString);
  if (isNaN(date.getTime())) return 'Earlier';
  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];
  const yesterdayStr = new Date(now.getTime() - 86400000).toISOString().split('T')[0];
  const dStr = date.toISOString().split('T')[0];
  if (dStr === todayStr) return 'Today';
  if (dStr === yesterdayStr) return 'Yesterday';
  return date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
}

function getActionStyle(action: HistoryActionType, source?: string) {
  switch (action) {
    case 'CREATED':
      return { bg: '#ecfdf5', color: '#059669', border: '#a7f3d0', label: 'Created', icon: <PlusIcon size={13} color="#059669" /> };
    case 'STAGE_CHANGE':
      return { bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe', label: 'Stage Move', icon: <CheckCircleIcon size={13} color="#1d4ed8" /> };
    case 'STATUS_CHANGE':
      return { bg: '#eef2ff', color: '#4338ca', border: '#c7d2fe', label: 'Status Update', icon: <CheckCircleIcon size={13} color="#4338ca" /> };
    case 'PAYMENT':
      return { bg: '#ecfdf5', color: '#047857', border: '#6ee7b7', label: 'Payment', icon: <IndianRupeeIcon size={13} color="#047857" /> };
    case 'UPDATED':
      return { bg: '#fffbeb', color: '#b45309', border: '#fde68a', label: 'Field Edit', icon: <EditIcon size={13} color="#b45309" /> };
    case 'SHARED':
      return {
        bg: '#f5f3ff',
        color: '#6d28d9',
        border: '#ddd6fe',
        label: source === 'WhatsApp' ? 'WhatsApp' : 'Shared',
        icon: source === 'WhatsApp' ? <WhatsAppIcon size={13} color="#6d28d9" /> : <ShareIcon size={13} color="#6d28d9" />,
      };
    case 'NOTE_ADDED':
      return {
        bg: '#f0fdfa',
        color: '#0f766e',
        border: '#99f6e4',
        label: source || 'Activity',
        icon: source === 'Call' ? <PhoneIcon size={13} color="#0f766e" /> : <MessageCircleIcon size={13} color="#0f766e" />,
      };
    case 'DELETED':
      return { bg: '#fef2f2', color: '#dc2626', border: '#fecaca', label: 'Deleted', icon: <TrashIcon size={13} color="#dc2626" /> };
    case 'RESTORED':
      return { bg: '#ecfdf5', color: '#15803d', border: '#bbf7d0', label: 'Restored', icon: <RotateCcwIcon size={13} color="#15803d" /> };
    default:
      return { bg: '#f8fafc', color: '#475569', border: '#e2e8f0', label: 'Event', icon: <ClockIcon size={13} color="#475569" /> };
  }
}

export function RecordHistoryDrawer({
  isOpen,
  onClose,
  entityType,
  entityId,
  entityTitle,
  entitySubtitle,
}: RecordHistoryDrawerProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [events, setEvents] = useState<HistoryTimelineEvent[]>([]);
  const [linkedEvents, setLinkedEvents] = useState<HistoryTimelineEvent[]>([]);
  const [includeLinked, setIncludeLinked] = useState(true);
  const [filterTab, setFilterTab] = useState<FilterTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [summary, setSummary] = useState<{
    title?: string;
    subtitle?: string;
    viewsCount?: number;
    sharesCount?: number;
  } | null>(null);
  const [stats, setStats] = useState<HistoryStats>({
    total: 0,
    statusMoves: 0,
    edits: 0,
    shares: 0,
    notes: 0,
    linkedCount: 0,
  });

  const loadHistory = useCallback(async () => {
    if (!entityId) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch(
        `/api/history?entityType=${encodeURIComponent(entityType)}&entityId=${encodeURIComponent(entityId)}`,
        { cache: 'no-store' }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not load event history.');
      } else {
        setEvents(data.events || []);
        setLinkedEvents(data.linkedEvents || []);
        setSummary(data.recordSummary || null);
        if (data.stats) setStats(data.stats);
      }
    } catch {
      setError('Network error while loading event timeline.');
    } finally {
      setLoading(false);
    }
  }, [entityType, entityId]);

  useEffect(() => {
    if (isOpen && entityId) {
      setFilterTab('all');
      setSearchQuery('');
      loadHistory();
    }
  }, [isOpen, entityId, entityType, loadHistory]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const combinedEvents = useMemo(() => {
    const base = includeLinked ? [...events, ...linkedEvents] : [...events];
    return base.sort(
      (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
    );
  }, [events, linkedEvents, includeLinked]);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return combinedEvents.filter((ev) => {
      if (filterTab === 'status' && !['STATUS_CHANGE', 'STAGE_CHANGE', 'PAYMENT', 'CREATED', 'DELETED', 'RESTORED'].includes(ev.action)) {
        return false;
      }
      if (filterTab === 'edits' && ev.action !== 'UPDATED') {
        return false;
      }
      if (filterTab === 'shares' && ev.action !== 'SHARED') {
        return false;
      }
      if (filterTab === 'notes' && ev.action !== 'NOTE_ADDED') {
        return false;
      }
      if (q) {
        const hay = [
          ev.title,
          ev.description,
          ev.actorName,
          ev.source,
          ev.linkedLabel,
          ...(ev.changes || []).map((c) => `${c.label} ${c.from} ${c.to}`),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [combinedEvents, filterTab, searchQuery]);

  const groupedByDate = useMemo(() => {
    const groups: Array<{ label: string; items: HistoryTimelineEvent[] }> = [];
    for (const ev of filteredEvents) {
      const label = getDateGroupLabel(ev.createdAt);
      const lastGroup = groups[groups.length - 1];
      if (lastGroup && lastGroup.label === label) {
        lastGroup.items.push(ev);
      } else {
        groups.push({ label, items: [ev] });
      }
    }
    return groups;
  }, [filteredEvents]);

  if (!isOpen) return null;

  const meta = ENTITY_META[entityType];
  const displayTitle = summary?.title || entityTitle || 'Record History';
  const displaySubtitle = summary?.subtitle || entitySubtitle || '';

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.52)',
        backdropFilter: 'blur(3px)',
        zIndex: 10020,
        display: 'flex',
        justifyContent: 'flex-end',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 560,
          height: '100%',
          backgroundColor: '#ffffff',
          boxShadow: '-12px 0 40px rgba(15, 23, 42, 0.18)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* ── HEADER ── */}
        <div
          style={{
            padding: '18px 22px 14px',
            borderBottom: '1px solid #e2e8f0',
            backgroundColor: '#f8fafc',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    fontSize: 11,
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    letterSpacing: '0.04em',
                    padding: '3px 9px',
                    borderRadius: 999,
                    backgroundColor: meta.bg,
                    color: meta.accent,
                    border: `1px solid ${meta.border}`,
                  }}
                >
                  <span>{meta.emoji}</span>
                  <span>{meta.label} History</span>
                </span>

                {entityType === 'Property' && (summary?.viewsCount !== undefined || summary?.sharesCount !== undefined) && (
                  <span style={{ fontSize: 11, fontWeight: 700, color: '#64748b', backgroundColor: '#ffffff', border: '1px solid #e2e8f0', padding: '2px 8px', borderRadius: 999 }}>
                    👁️ {summary?.viewsCount || 0} views • 📤 {summary?.sharesCount || 0} shares
                  </span>
                )}
              </div>

              <h2
                style={{
                  margin: 0,
                  fontSize: 17.5,
                  fontWeight: 800,
                  color: '#0f172a',
                  lineHeight: 1.3,
                  wordBreak: 'break-word',
                }}
              >
                {displayTitle}
              </h2>
              {displaySubtitle && (
                <div style={{ fontSize: 12.5, color: '#64748b', fontWeight: 500, marginTop: 3 }}>
                  {displaySubtitle}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
              <button
                type="button"
                onClick={loadHistory}
                title="Refresh Event History"
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  border: '1px solid #cbd5e1',
                  backgroundColor: '#ffffff',
                  color: '#475569',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                }}
              >
                <RotateCcwIcon size={14} color="#475569" />
              </button>
              <button
                type="button"
                onClick={onClose}
                title="Close History Drawer"
                aria-label="Close History Drawer"
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  border: '1px solid #cbd5e1',
                  backgroundColor: '#ffffff',
                  color: '#475569',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                }}
              >
                <XIcon size={16} color="#475569" />
              </button>
            </div>
          </div>

          {/* ── COMPACT STATS STRIP ── */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              gap: 8,
              marginTop: 12,
            }}
          >
            {[
              { label: 'Events', value: stats.total, color: '#0f172a' },
              { label: 'Stage/Status', value: stats.statusMoves, color: '#1d4ed8' },
              { label: 'Field Edits', value: stats.edits, color: '#b45309' },
              { label: 'Notes/Shares', value: stats.notes + stats.shares, color: '#059669' },
            ].map((st) => (
              <div
                key={st.label}
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: 8,
                  padding: '6px 8px',
                  textAlign: 'center',
                }}
              >
                <div style={{ fontSize: 15, fontWeight: 800, color: st.color }}>{st.value}</div>
                <div style={{ fontSize: 10.5, fontWeight: 600, color: '#64748b' }}>{st.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* ── FILTER & SEARCH BAR ── */}
        <div
          style={{
            padding: '10px 22px',
            borderBottom: '1px solid #e2e8f0',
            backgroundColor: '#f8fafc',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, overflowX: 'auto', paddingBottom: 2 }}>
            {(
              [
                { id: 'all', label: `All (${combinedEvents.length})` },
                { id: 'status', label: 'Stage / Status' },
                { id: 'edits', label: 'Edits' },
                { id: 'shares', label: 'Shares' },
                { id: 'notes', label: 'Notes & Calls' },
              ] as const
            ).map((tab) => {
              const active = filterTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterTab(tab.id)}
                  style={{
                    fontSize: 11.5,
                    fontWeight: 700,
                    padding: '4px 10px',
                    borderRadius: 6,
                    border: `1px solid ${active ? '#0f172a' : '#e2e8f0'}`,
                    backgroundColor: active ? '#0f172a' : '#ffffff',
                    color: active ? '#ffffff' : '#475569',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {tab.label}
                </button>
              );
            })}

            {linkedEvents.length > 0 && (
              <button
                type="button"
                onClick={() => setIncludeLinked((v) => !v)}
                title="Show or hide related activity from connected Deals, Site Visits, Documents, Invoices, and Tasks"
                style={{
                  marginLeft: 'auto',
                  fontSize: 11,
                  fontWeight: 700,
                  padding: '4px 9px',
                  borderRadius: 6,
                  border: `1px solid ${includeLinked ? '#a7f3d0' : '#cbd5e1'}`,
                  backgroundColor: includeLinked ? '#ecfdf5' : '#ffffff',
                  color: includeLinked ? '#047857' : '#64748b',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                🔗 Related Activity ({linkedEvents.length})
              </button>
            )}
          </div>

          <div style={{ position: 'relative' }}>
            <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}>
              <SearchIcon size={13} color="#94a3b8" />
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search event history, changed fields, or agent name..."
              style={{
                width: '100%',
                padding: '6px 10px 6px 30px',
                fontSize: 12.5,
                border: '1px solid #e2e8f0',
                borderRadius: 7,
                backgroundColor: '#ffffff',
                outline: 'none',
                color: '#0f172a',
                boxSizing: 'border-box',
              }}
            />
          </div>
        </div>

        {/* ── TIMELINE SCROLL BODY ── */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '18px 22px 28px',
            backgroundColor: '#ffffff',
          }}
        >
          {error && (
            <div
              style={{
                padding: '10px 14px',
                borderRadius: 8,
                backgroundColor: '#fef2f2',
                border: '1px solid #fecaca',
                color: '#b91c1c',
                fontSize: 12.5,
                fontWeight: 600,
                marginBottom: 14,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span>{error}</span>
              <button
                type="button"
                onClick={loadHistory}
                style={{ background: 'none', border: 'none', color: '#991b1b', fontWeight: 700, cursor: 'pointer', textDecoration: 'underline' }}
              >
                Retry
              </button>
            </div>
          )}

          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  style={{
                    height: 82,
                    borderRadius: 12,
                    backgroundColor: '#f8fafc',
                    border: '1px solid #f1f5f9',
                    padding: 14,
                  }}
                >
                  <div style={{ width: '45%', height: 12, borderRadius: 6, backgroundColor: '#e2e8f0', marginBottom: 10 }} />
                  <div style={{ width: '80%', height: 10, borderRadius: 6, backgroundColor: '#e2e8f0' }} />
                </div>
              ))}
            </div>
          ) : groupedByDate.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '44px 16px', color: '#94a3b8' }}>
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 10 }}>
                <ClockIcon size={34} color="#cbd5e1" />
              </div>
              <div style={{ fontSize: 14.5, fontWeight: 700, color: '#0f172a', marginBottom: 4 }}>
                No matching events found
              </div>
              <div style={{ fontSize: 12.5, color: '#64748b' }}>
                Changes, status updates, and related activities for this record will appear here automatically.
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
              {groupedByDate.map((group) => (
                <div key={group.label}>
                  {/* Date Separator */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 800,
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        color: '#475569',
                        backgroundColor: '#f1f5f9',
                        padding: '3px 10px',
                        borderRadius: 999,
                      }}
                    >
                      {group.label}
                    </span>
                    <div style={{ flex: 1, height: 1, backgroundColor: '#f1f5f9' }} />
                  </div>

                  {/* Events Vertical Rail */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingLeft: 14, borderLeft: '2px solid #e2e8f0' }}>
                    {group.items.map((ev) => {
                      const st = getActionStyle(ev.action, ev.source);
                      const timeStr = new Date(ev.createdAt).toLocaleTimeString('en-IN', {
                        hour: '2-digit',
                        minute: '2-digit',
                      });

                      return (
                        <div
                          key={ev.id}
                          style={{
                            position: 'relative',
                            backgroundColor: ev.isLinked ? '#fafafa' : '#ffffff',
                            border: `1px solid ${ev.isLinked ? '#e2e8f0' : '#e2e8f0'}`,
                            borderRadius: 12,
                            padding: '12px 14px',
                            boxShadow: '0 1px 3px rgba(15, 23, 42, 0.03)',
                          }}
                        >
                          {/* Timeline Node Dot */}
                          <div
                            style={{
                              position: 'absolute',
                              left: -25,
                              top: 14,
                              width: 20,
                              height: 20,
                              borderRadius: '50%',
                              backgroundColor: st.bg,
                              border: `1.5px solid ${st.border}`,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            {st.icon}
                          </div>

                          {/* Top Row */}
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, flexWrap: 'wrap', marginBottom: 5 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                              <span
                                style={{
                                  fontSize: 10.5,
                                  fontWeight: 800,
                                  padding: '2px 7px',
                                  borderRadius: 6,
                                  backgroundColor: st.bg,
                                  color: st.color,
                                  border: `1px solid ${st.border}`,
                                  textTransform: 'uppercase',
                                }}
                              >
                                {st.label}
                              </span>
                              {ev.isLinked && ev.linkedLabel && (
                                <span
                                  style={{
                                    fontSize: 10.5,
                                    fontWeight: 700,
                                    padding: '2px 7px',
                                    borderRadius: 6,
                                    backgroundColor: '#eff6ff',
                                    color: '#1d4ed8',
                                    border: '1px solid #bfdbfe',
                                  }}
                                >
                                  🔗 {ev.linkedLabel}
                                </span>
                              )}
                            </div>

                            <span style={{ fontSize: 11, fontWeight: 600, color: '#94a3b8', whiteSpace: 'nowrap' }} title={ev.createdAt}>
                              {timeStr} • {formatRelativeTime(ev.createdAt)}
                            </span>
                          </div>

                          {/* Event Title & Description */}
                          <div style={{ fontSize: 13.5, fontWeight: 700, color: '#0f172a', marginBottom: 3 }}>
                            {ev.title}
                          </div>
                          {ev.description && (
                            <div style={{ fontSize: 12.5, color: '#475569', lineHeight: 1.45 }}>
                              {ev.description}
                            </div>
                          )}

                          {/* Structured Field Diffs */}
                          {ev.changes && ev.changes.length > 0 && (
                            <div
                              style={{
                                marginTop: 9,
                                padding: '8px 10px',
                                borderRadius: 8,
                                backgroundColor: '#f8fafc',
                                border: '1px solid #f1f5f9',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: 5,
                              }}
                            >
                              {ev.changes.map((chg, idx) => (
                                <div
                                  key={`${chg.field}_${idx}`}
                                  style={{
                                    fontSize: 11.5,
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 6,
                                    flexWrap: 'wrap',
                                  }}
                                >
                                  <span style={{ fontWeight: 700, color: '#334155', minWidth: 96 }}>{chg.label}:</span>
                                  <span
                                    style={{
                                      backgroundColor: '#fee2e2',
                                      color: '#991b1b',
                                      padding: '1px 6px',
                                      borderRadius: 4,
                                      textDecoration: 'line-through',
                                    }}
                                  >
                                    {chg.from}
                                  </span>
                                  <span style={{ color: '#94a3b8', fontWeight: 700 }}>→</span>
                                  <span
                                    style={{
                                      backgroundColor: '#dcfce7',
                                      color: '#166534',
                                      padding: '1px 6px',
                                      borderRadius: 4,
                                      fontWeight: 700,
                                    }}
                                  >
                                    {chg.to}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Footer Actor & Source */}
                          <div
                            style={{
                              marginTop: 8,
                              paddingTop: 6,
                              borderTop: '1px solid #f1f5f9',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              fontSize: 11,
                              color: '#64748b',
                            }}
                          >
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 600 }}>
                              <UserIcon size={11} color="#94a3b8" />
                              <span>{ev.actorName || 'Agent'}</span>
                            </span>
                            <span style={{ fontWeight: 600, color: '#94a3b8' }}>
                              {ev.source || 'CRM'}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
