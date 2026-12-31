'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { ShareModal } from '@/components/ui/ShareModal';
import {
  ClientPropertyShareModal,
  ClientPropertyShareRecipient,
  ShareablePropertyItem,
} from '@/components/ui/ClientPropertyShareModal';
import { SearchBar } from '@/components/ui/SearchBar';
import { formatINR } from '@/lib/formatters';
import { getLocalDateStr, matchesSiteVisitSchedule } from '@/lib/site-visit-schedule';
import {
  PhoneIcon,
  WhatsAppIcon,
  ShareIcon,
  CheckIcon,
  PlusIcon,
  ArrowRightIcon,
  CalendarIcon,
  BuildingIcon,
  CheckSquareIcon,
  UsersIcon,
  TrendingUpIcon,
  ReceiptIcon,
  FileTextIcon,
} from '@/components/icons/NavIcons';

// ─── Interfaces ───────────────────────────────────────────────────────────────
interface VisitItem {
  id: string;
  property: string;
  propertyId?: string;
  client: string;
  clientPhone?: string;
  date: string;
  timeSlot?: string;
  slotTime?: string;
  locality?: string;
  status: string;
  source?: string;
  purpose?: string;
  notes?: string;
}

interface LeadItem {
  id: string;
  name: string;
  phone: string;
  email?: string;
  bhkNeeded?: string | string[];
  budgetMax?: number | string;
  budgetMin?: number | string;
  budget?: number | string;
  city?: string;
  preferredLocalities?: string[] | string;
  locationPreference?: string;
  linkedProperties?: string[];
  status: string;
  priority?: string;
  urgency?: string;
  leadPurpose?: string;
  purpose?: string;
  requirement?: string;
  notes?: string;
}

interface TaskItem {
  id: string;
  title: string;
  assignedTo?: string;
  dueDate?: string;
  category?: string;
  priority?: string;
  status: string;
}

interface PropertyItem {
  id: string;
  title: string;
  price: number;
  bhk?: string;
  bedrooms?: number | string;
  locality?: string;
  city?: string;
  location?: string;
  carpetAreaSqFt?: number | string;
  furnishing?: string;
  purpose?: string;
  listingType?: string;
  status?: string;
  publicToken?: string;
  media?: Array<{ id?: string; url?: string; tag?: string; isCover?: boolean }>;
  images?: string[];
  image?: string;
  [key: string]: any;
}

interface DealItem {
  id: string;
  title?: string;
  dealValue?: number | string;
  stage?: string;
  status?: string;
  [key: string]: any;
}

interface PriorityActionItem {
  id: string;
  category: 'Overdue' | 'Due Soon' | 'Site Visit' | 'New Inquiry';
  title: string;
  subtitle: string;
  time: string;
  phone?: string;
  lead?: LeadItem;
  visit?: VisitItem;
  task?: TaskItem;
}

function toDisplayString(val: unknown): string {
  if (typeof val === 'string') return val.trim();
  if (Array.isArray(val)) return val.map(v => toDisplayString(v)).filter(Boolean).join(', ');
  if (typeof val === 'number' && !Number.isNaN(val)) return String(val);
  return '';
}

function formatBudgetDisplay(lead: LeadItem): string {
  const num = Number(lead.budgetMax ?? lead.budgetMin ?? lead.budget);
  if (!Number.isNaN(num) && num > 0) return formatINR(num);
  const str = toDisplayString(lead.budget || lead.budgetMax);
  return str || 'Budget open';
}

export default function DashboardPage() {
  const { data: session } = useSession();
  const router = useRouter();

  // ── Core CRM Data State ─────────────────────────────────────────────────────
  const [visits, setVisits] = useState<VisitItem[]>([]);
  const [isTodayVisits, setIsTodayVisits] = useState(true);
  const [leads, setLeads] = useState<LeadItem[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [properties, setProperties] = useState<PropertyItem[]>([]);
  const [deals, setDeals] = useState<DealItem[]>([]);
  const [loading, setLoading] = useState(true);

  // ── Workspace Filters & Quick Task ──────────────────────────────────────────
  const [priorityFilter, setPriorityFilter] = useState<'all' | 'overdue' | 'visits' | 'inquiries' | 'tasks'>('all');
  const [prioritySearch, setPrioritySearch] = useState('');
  const [newTaskInput, setNewTaskInput] = useState('');
  const [addingTask, setAddingTask] = useState(false);

  // ── Modals & Toast ──────────────────────────────────────────────────────────
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [selectedPropertyForShare, setSelectedPropertyForShare] = useState<PropertyItem | null>(null);
  const [shareRecipient, setShareRecipient] = useState<ClientPropertyShareRecipient | null>(null);
  const [toastMsg, setToastMsg] = useState('');

  // ── Super Admin Redirect ────────────────────────────────────────────────────
  useEffect(() => {
    if (session?.user) {
      const u = session.user as any;
      if (String(u.role || '').toUpperCase() === 'SUPER_ADMIN') {
        window.location.href = '/admin';
      }
    }
  }, [session]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3200);
  };

  // ── Fetch Dashboard Data in Parallel ────────────────────────────────────────
  useEffect(() => {
    Promise.all([
      fetch('/api/site-visits').then(r => r.json()).catch(() => ({})),
      fetch('/api/leads').then(r => r.json()).catch(() => ({})),
      fetch('/api/tasks').then(r => r.json()).catch(() => ({})),
      fetch('/api/properties').then(r => r.json()).catch(() => ({})),
      fetch('/api/deals').then(r => r.json()).catch(() => ({})),
    ])
      .then(([visitsData, leadsData, tasksData, propertiesData, dealsData]) => {
        const todayStr = getLocalDateStr();

        if (visitsData.siteVisits) {
          const todayList = visitsData.siteVisits.filter((v: VisitItem) =>
            matchesSiteVisitSchedule(v.date, 'Today', todayStr)
          );
          if (todayList.length > 0) {
            setVisits(todayList);
            setIsTodayVisits(true);
          } else {
            const upcoming = visitsData.siteVisits
              .filter((v: VisitItem) => matchesSiteVisitSchedule(v.date, 'Upcoming', todayStr))
              .sort((a: VisitItem, b: VisitItem) => a.date.localeCompare(b.date));
            setVisits(upcoming);
            setIsTodayVisits(false);
          }
        }

        if (leadsData.leads) setLeads(leadsData.leads);
        if (tasksData.tasks) setTasks(tasksData.tasks);
        if (propertiesData.properties) setProperties(propertiesData.properties);
        if (dealsData.deals) setDeals(dealsData.deals);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  // ── Greeting & Today Date ───────────────────────────────────────────────────
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const agentName = session?.user?.name || 'Broker';
  const firstName = agentName.split(' ')[0] || 'Broker';

  const todayFormatted = useMemo(() => {
    return new Date().toLocaleDateString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }, []);

  // ── Derived KPIs & Pipeline Breakdown ───────────────────────────────────────
  const todayVisitsCount = useMemo(() => {
    const todayStr = getLocalDateStr();
    return isTodayVisits
      ? visits.length
      : visits.filter(v => matchesSiteVisitSchedule(v.date, 'Today', todayStr)).length;
  }, [isTodayVisits, visits]);

  const pendingVisitsCount = useMemo(
    () => visits.filter(v => v.status !== 'Completed' && v.status !== 'Cancelled').length,
    [visits]
  );

  const hotLeads = useMemo(() => {
    return leads.filter(
      l =>
        (l.priority && l.priority.toLowerCase().includes('hot')) ||
        (l.status && l.status.toLowerCase().includes('hot')) ||
        (l.urgency && l.urgency.toLowerCase().includes('immediate'))
    );
  }, [leads]);

  const newInquiriesCount = useMemo(
    () => leads.filter(l => l.status === 'New Inbound' || l.status === 'New').length,
    [leads]
  );

  const pendingTasksCount = useMemo(() => tasks.filter(t => t.status !== 'Completed').length, [tasks]);
  const overdueTasksCount = useMemo(() => {
    const todayStr = new Date().toISOString().split('T')[0];
    return tasks.filter(t => t.status !== 'Completed' && Boolean(t.dueDate && t.dueDate < todayStr)).length;
  }, [tasks]);

  const activeDeals = useMemo(
    () => deals.filter(d => !['Closed Won', 'Closed Lost', 'Lost', 'Dead'].includes(d.stage || '')),
    [deals]
  );

  const totalDealsValue = useMemo(() => {
    let sum = 0;
    activeDeals.forEach(d => {
      const val = typeof d.dealValue === 'number' ? d.dealValue : parseFloat(String(d.dealValue || '0'));
      if (!Number.isNaN(val)) sum += val;
    });
    return sum > 0 ? formatINR(sum) : '₹0';
  }, [activeDeals]);

  const pipelineStages = useMemo(() => {
    const countMatch = (matcher: (s: string) => boolean) =>
      deals.filter(d => matcher((d.stage || '').toLowerCase())).length;

    return [
      { label: 'Offer / Negotiation', count: countMatch(s => s.includes('offer') || s.includes('negot')), color: '#2563eb', bg: '#eff6ff' },
      { label: 'Token Received', count: countMatch(s => s.includes('token')), color: '#d97706', bg: '#fffbeb' },
      { label: 'Agreement', count: countMatch(s => s.includes('agree')), color: '#7c3aed', bg: '#f5f3ff' },
      { label: 'Registration / Won', count: countMatch(s => s.includes('registr') || s.includes('won') || s.includes('closing')), color: '#059669', bg: '#ecfdf5' },
    ];
  }, [deals]);

  // ── Handlers ────────────────────────────────────────────────────────────────
  const handleCallClient = (phone?: string) => {
    if (!phone) return;
    window.location.href = `tel:${phone.replace(/\s+/g, '')}`;
  };

  const openWhatsAppFlatsPickerForLead = (lead: LeadItem) => {
    setShareRecipient({
      kind: 'lead',
      id: lead.id,
      name: lead.name,
      phone: lead.phone,
      email: lead.email,
      purpose: lead.purpose || lead.leadPurpose,
      bhkNeeded: lead.bhkNeeded,
      budgetMax: lead.budgetMax,
      budgetText: toDisplayString(lead.budget),
      location: lead.preferredLocalities || lead.locationPreference || lead.city,
      linkedProperties: Array.isArray(lead.linkedProperties) ? lead.linkedProperties : [],
    });
  };

  const handleToggleTaskStatus = async (task: TaskItem) => {
    const newStatus = task.status === 'Completed' ? 'Pending' : 'Completed';
    setTasks(prev => prev.map(t => (t.id === task.id ? { ...t, status: newStatus } : t)));
    showToast(newStatus === 'Completed' ? 'Task marked complete' : 'Task reopened');
    try {
      await fetch('/api/tasks', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: task.id, status: newStatus }),
      });
    } catch (e) {
      console.error('Failed to update task', e);
    }
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskInput.trim() || addingTask) return;
    setAddingTask(true);

    const title = newTaskInput.trim();
    setNewTaskInput('');

    try {
      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          priority: 'High',
          status: 'Pending',
          category: 'Follow-up Call',
        }),
      });
      const data = await res.json();
      if (data.task) {
        setTasks(prev => [data.task, ...prev]);
        showToast('Follow-up task added');
      }
    } catch (e) {
      console.error('Failed to create task', e);
    } finally {
      setAddingTask(false);
    }
  };

  const handleCompleteVisit = async (visitId: string) => {
    setVisits(prev => prev.map(v => (v.id === visitId ? { ...v, status: 'Completed' } : v)));
    showToast('Site visit marked completed');
    try {
      await fetch('/api/site-visits', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: visitId, status: 'Completed' }),
      });
    } catch (e) {
      console.error('Failed to complete visit', e);
    }
  };

  // ── Priority Queue Builder ──────────────────────────────────────────────────
  const allPriorities = useMemo<PriorityActionItem[]>(() => {
    const list: PriorityActionItem[] = [];
    const todayStr = new Date().toISOString().split('T')[0];

    tasks
      .filter(t => t.status !== 'Completed')
      .forEach(task => {
        const isOverdue = Boolean(task.dueDate && task.dueDate < todayStr);
        list.push({
          id: `task-${task.id}`,
          category: isOverdue ? 'Overdue' : 'Due Soon',
          title: task.title,
          subtitle: task.category || 'Follow-up Task',
          time: task.dueDate || 'Today',
          task,
        });
      });

    visits
      .filter(v => v.status !== 'Completed' && v.status !== 'Cancelled')
      .forEach(v => {
        list.push({
          id: `visit-${v.id}`,
          category: 'Site Visit',
          title: v.property ? `${v.client} — ${v.property}` : `Site Visit: ${v.client}`,
          subtitle: `${v.locality || 'Site visit'}${v.date ? ` • ${v.date}` : ''}`,
          time: v.timeSlot || v.slotTime || 'TBD',
          phone: v.clientPhone,
          visit: v,
        });
      });

    leads
      .filter(l => !['Closed Won', 'Closed Lost', 'Dropped'].includes(l.status || ''))
      .slice(0, 10)
      .forEach(lead => {
        const locality = toDisplayString(lead.preferredLocalities || lead.locationPreference || lead.city) || 'Preferred locality';
        const bhk = toDisplayString(lead.bhkNeeded) || 'Requirement open';
        const budget = formatBudgetDisplay(lead);

        list.push({
          id: `lead-${lead.id}`,
          category: 'New Inquiry',
          title: lead.name,
          subtitle: `${bhk} in ${locality} • ${budget}`,
          time: lead.status || 'Active',
          phone: lead.phone,
          lead,
        });
      });

    return list;
  }, [tasks, visits, leads]);

  const queueCounts = useMemo(() => {
    return {
      all: allPriorities.length,
      overdue: allPriorities.filter(i => i.category === 'Overdue').length,
      visits: allPriorities.filter(i => i.category === 'Site Visit').length,
      inquiries: allPriorities.filter(i => i.category === 'New Inquiry').length,
      tasks: allPriorities.filter(i => Boolean(i.task)).length,
    };
  }, [allPriorities]);

  const filteredPriorities = useMemo(() => {
    return allPriorities.filter(item => {
      if (priorityFilter === 'overdue' && item.category !== 'Overdue') return false;
      if (priorityFilter === 'visits' && item.category !== 'Site Visit') return false;
      if (priorityFilter === 'inquiries' && item.category !== 'New Inquiry') return false;
      if (priorityFilter === 'tasks' && !item.task) return false;

      if (prioritySearch.trim()) {
        const q = prioritySearch.toLowerCase();
        return item.title.toLowerCase().includes(q) || item.subtitle.toLowerCase().includes(q);
      }
      return true;
    });
  }, [allPriorities, priorityFilter, prioritySearch]);

  // ── Quick Featured Inventory for Fast Sharing ───────────────────────────────
  const quickShareProperties = useMemo(() => {
    return properties
      .filter(p => (p.status || 'Available').toLowerCase() === 'available')
      .slice(0, 3);
  }, [properties]);

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '65vh', flexDirection: 'column', gap: 14 }}>
        <div style={{ width: 40, height: 40, border: '3px solid #e2e8f0', borderTopColor: 'var(--primary)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        <span style={{ color: '#64748b', fontSize: 14, fontWeight: 600 }}>Loading today&apos;s workspace...</span>
      </div>
    );
  }

  return (
    <div className="dashboard-page-container animate-enter" style={{ maxWidth: 1320, margin: '0 auto', paddingBottom: 60 }}>

      {/* Toast */}
      {toastMsg && (
        <div style={{
          position: 'fixed',
          bottom: 24,
          right: 24,
          zIndex: 9999,
          backgroundColor: '#0f172a',
          color: '#ffffff',
          padding: '10px 18px',
          borderRadius: 10,
          fontSize: 13,
          fontWeight: 700,
          boxShadow: '0 10px 25px rgba(15, 23, 42, 0.22)',
        }}>
          {toastMsg}
        </div>
      )}

      {/* ─── 1. HEADER & 1-CLICK LAUNCH BAR ──────────────────────────────────── */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-end',
        flexWrap: 'wrap',
        gap: 16,
        marginBottom: 22,
      }}>
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 12,
              fontWeight: 700,
              color: '#475569',
              backgroundColor: '#ffffff',
              border: '1px solid #e2e8f0',
              padding: '4px 10px',
              borderRadius: 999,
            }}>
              <CalendarIcon size={13} color="var(--primary)" />
              <span>{todayFormatted}</span>
            </span>
            <span style={{ fontSize: 12.5, fontWeight: 600, color: '#64748b' }}>
              {pendingVisitsCount} pending {pendingVisitsCount === 1 ? 'visit' : 'visits'} • {pendingTasksCount} open {pendingTasksCount === 1 ? 'task' : 'tasks'}
            </span>
          </div>
          <h1 style={{ fontSize: 26, fontWeight: 800, color: '#0f172a', margin: 0, letterSpacing: '-0.025em' }}>
            {greeting}, {firstName}
          </h1>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <Link
            href="/dashboard/leads?new=true"
            style={{
              textDecoration: 'none',
              backgroundColor: '#059669',
              color: '#ffffff',
              padding: '9px 14px',
              borderRadius: 9,
              fontSize: 13,
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <PlusIcon size={14} color="#ffffff" />
            <span>Add Inquiry</span>
          </Link>
          <Link
            href="/dashboard/properties?new=true"
            style={{
              textDecoration: 'none',
              backgroundColor: '#ffffff',
              color: '#0f172a',
              border: '1px solid #cbd5e1',
              padding: '9px 14px',
              borderRadius: 9,
              fontSize: 13,
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <BuildingIcon size={14} color="#2563eb" />
            <span>Add Property</span>
          </Link>
          <Link
            href="/dashboard/site-visits?new=true"
            style={{
              textDecoration: 'none',
              backgroundColor: '#ffffff',
              color: '#0f172a',
              border: '1px solid #cbd5e1',
              padding: '9px 14px',
              borderRadius: 9,
              fontSize: 13,
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <CalendarIcon size={14} color="#d97706" />
            <span>Book Site Visit</span>
          </Link>
        </div>
      </div>

      {/* ─── 2. KPI SNAPSHOT CARDS ───────────────────────────────────────────── */}
      <div className="responsive-grid-4" style={{ marginBottom: 16 }}>
        <Link
          href="/dashboard/leads"
          style={{
            textDecoration: 'none',
            backgroundColor: '#ffffff',
            border: '1px solid var(--border)',
            borderRadius: 14,
            padding: '16px 18px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12.5, fontWeight: 700, color: '#64748b' }}>Active Inquiries</span>
            <UsersIcon size={16} color="#059669" />
          </div>
          <div style={{ fontSize: 30, fontWeight: 800, color: '#0f172a', margin: '6px 0 8px', letterSpacing: '-0.02em' }}>
            {leads.length}
          </div>
          <div style={{ fontSize: 12, fontWeight: 700, color: '#059669' }}>
            {newInquiriesCount} new • {hotLeads.length} hot priority
          </div>
        </Link>

        <Link
          href={isTodayVisits ? '/dashboard/site-visits?schedule=today' : '/dashboard/site-visits?schedule=upcoming'}
          style={{
            textDecoration: 'none',
            backgroundColor: '#ffffff',
            border: '1px solid var(--border)',
            borderRadius: 14,
            padding: '16px 18px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12.5, fontWeight: 700, color: '#64748b' }}>
              {isTodayVisits ? "Today's Site Visits" : 'Upcoming Site Visits'}
            </span>
            <CalendarIcon size={16} color="#2563eb" />
          </div>
          <div style={{ fontSize: 30, fontWeight: 800, color: '#0f172a', margin: '6px 0 8px', letterSpacing: '-0.02em' }}>
            {visits.length}
          </div>
          <div style={{ fontSize: 12, fontWeight: 700, color: '#2563eb' }}>
            {todayVisitsCount} scheduled today • {pendingVisitsCount} pending
          </div>
        </Link>

        <Link
          href="/dashboard/tasks"
          style={{
            textDecoration: 'none',
            backgroundColor: '#ffffff',
            border: '1px solid var(--border)',
            borderRadius: 14,
            padding: '16px 18px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12.5, fontWeight: 700, color: '#64748b' }}>Follow-up Tasks</span>
            <CheckSquareIcon size={16} color={overdueTasksCount > 0 ? '#dc2626' : '#64748b'} />
          </div>
          <div style={{ fontSize: 30, fontWeight: 800, color: '#0f172a', margin: '6px 0 8px', letterSpacing: '-0.02em' }}>
            {pendingTasksCount}
          </div>
          <div style={{ fontSize: 12, fontWeight: 700, color: overdueTasksCount > 0 ? '#dc2626' : '#475569' }}>
            {overdueTasksCount > 0 ? `${overdueTasksCount} overdue follow-ups` : 'All tasks on schedule'}
          </div>
        </Link>

        <Link
          href="/dashboard/deals"
          style={{
            textDecoration: 'none',
            backgroundColor: '#ffffff',
            border: '1px solid var(--border)',
            borderRadius: 14,
            padding: '16px 18px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12.5, fontWeight: 700, color: '#64748b' }}>Active Pipeline</span>
            <TrendingUpIcon size={16} color="#7c3aed" />
          </div>
          <div style={{ fontSize: 30, fontWeight: 800, color: '#0f172a', margin: '6px 0 8px', letterSpacing: '-0.02em' }}>
            {activeDeals.length}
          </div>
          <div style={{ fontSize: 12, fontWeight: 700, color: '#0f172a' }}>
            {totalDealsValue} active value
          </div>
        </Link>
      </div>

      {/* ─── 3. COMPACT DEAL PIPELINE BAR ────────────────────────────────────── */}
      <Link
        href="/dashboard/deals"
        style={{
          textDecoration: 'none',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
          backgroundColor: '#ffffff',
          border: '1px solid var(--border)',
          borderRadius: 12,
          padding: '12px 18px',
          marginBottom: 20,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 12.5, fontWeight: 800, color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Deal Stages
          </span>
          <span style={{ fontSize: 12, color: '#64748b', fontWeight: 500 }} className="hide-on-mobile">
            ({deals.length} total tracked)
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {pipelineStages.map(st => (
            <div
              key={st.label}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
                padding: '5px 11px',
                borderRadius: 8,
                backgroundColor: st.bg,
                border: '1px solid rgba(15, 23, 42, 0.06)',
              }}
            >
              <span style={{ fontSize: 13, fontWeight: 800, color: st.color }}>{st.count}</span>
              <span style={{ fontSize: 12, fontWeight: 600, color: '#334155' }}>{st.label}</span>
            </div>
          ))}
          <span style={{ fontSize: 12.5, fontWeight: 700, color: '#059669', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <span>Open Board</span>
            <ArrowRightIcon size={13} color="#059669" />
          </span>
        </div>
      </Link>

      {/* ─── 4. TWO-COLUMN DAILY WORKSPACE ───────────────────────────────────── */}
      <div className="cockpit-grid">

        {/* ── LEFT COLUMN: WORK QUEUE ── */}
        <div style={{
          backgroundColor: '#ffffff',
          border: '1px solid var(--border)',
          borderRadius: 16,
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
        }}>
          {/* Queue Header */}
          <div style={{ padding: '18px 20px', borderBottom: '1px solid #f1f5f9' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
              <div>
                <h2 style={{ fontSize: 17, fontWeight: 800, color: '#0f172a', margin: 0 }}>
                  Today&apos;s Work Queue
                </h2>
                <p style={{ fontSize: 12.5, color: '#64748b', margin: '2px 0 0', fontWeight: 500 }}>
                  Call clients, send property portfolios on WhatsApp, or clear pending follow-ups.
                </p>
              </div>
              <div style={{ width: 220, maxWidth: '100%' }}>
                <SearchBar
                  value={prioritySearch}
                  onChange={setPrioritySearch}
                  placeholder="Search client or flat..."
                />
              </div>
            </div>

            {/* Filter Pills */}
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
              {[
                { key: 'all', label: `All (${queueCounts.all})` },
                { key: 'inquiries', label: `Buyers (${queueCounts.inquiries})` },
                { key: 'visits', label: `Site Visits (${queueCounts.visits})` },
                { key: 'tasks', label: `Tasks (${queueCounts.tasks})` },
                { key: 'overdue', label: `Overdue (${queueCounts.overdue})` },
              ].map(tab => {
                const active = priorityFilter === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setPriorityFilter(tab.key as any)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: 8,
                      border: active ? '1px solid #0f172a' : '1px solid #e2e8f0',
                      backgroundColor: active ? '#0f172a' : '#f8fafc',
                      color: active ? '#ffffff' : '#475569',
                      fontSize: 12.5,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Fast Inline Task Reminder Bar */}
            <form onSubmit={handleAddTask} style={{ display: 'flex', gap: 8 }}>
              <input
                type="text"
                placeholder="Add quick reminder (e.g. Call Kulkarni ji for token confirmation at 5 PM)..."
                value={newTaskInput}
                onChange={e => setNewTaskInput(e.target.value)}
                style={{
                  flex: 1,
                  padding: '8px 12px',
                  borderRadius: 8,
                  border: '1px solid #cbd5e1',
                  fontSize: 13,
                  color: '#0f172a',
                  outline: 'none',
                  backgroundColor: '#f8fafc',
                }}
              />
              <button
                type="submit"
                disabled={addingTask || !newTaskInput.trim()}
                style={{
                  backgroundColor: '#059669',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: 8,
                  padding: '8px 14px',
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: addingTask || !newTaskInput.trim() ? 'not-allowed' : 'pointer',
                  opacity: addingTask || !newTaskInput.trim() ? 0.55 : 1,
                  whiteSpace: 'nowrap',
                }}
              >
                + Add Task
              </button>
            </form>
          </div>

          {/* Queue Rows */}
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {filteredPriorities.length === 0 ? (
              <div style={{ padding: '44px 20px', textAlign: 'center', color: '#64748b' }}>
                <div style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', marginBottom: 4 }}>
                  Nothing pending in this view
                </div>
                <div style={{ fontSize: 13 }}>
                  Switch tabs above or add a new buyer inquiry or follow-up reminder.
                </div>
              </div>
            ) : (
              filteredPriorities.slice(0, 12).map(item => {
                const tagStyle =
                  item.category === 'Overdue'
                    ? { bg: '#fef2f2', color: '#dc2626', label: 'Overdue' }
                    : item.category === 'Site Visit'
                    ? { bg: '#eff6ff', color: '#2563eb', label: 'Visit' }
                    : item.category === 'New Inquiry'
                    ? { bg: '#ecfdf5', color: '#059669', label: 'Buyer' }
                    : { bg: '#fffbeb', color: '#b45309', label: 'Task' };

                return (
                  <div key={item.id} className="priority-item-row">
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="priority-item-top" style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                        <span style={{
                          fontSize: 11,
                          fontWeight: 800,
                          padding: '2px 8px',
                          borderRadius: 6,
                          backgroundColor: tagStyle.bg,
                          color: tagStyle.color,
                          flexShrink: 0,
                        }}>
                          {tagStyle.label}
                        </span>
                        <span style={{ fontSize: 11.5, fontWeight: 600, color: '#64748b' }}>
                          {item.time}
                        </span>
                      </div>

                      <div className="priority-item-title" style={{
                        fontSize: 14,
                        fontWeight: 700,
                        color: '#0f172a',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}>
                        {item.title}
                      </div>
                      <div className="priority-item-subtitle" style={{
                        fontSize: 12.5,
                        color: '#64748b',
                        marginTop: 2,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}>
                        {item.subtitle}
                      </div>
                    </div>

                    {/* Direct Unified Actions */}
                    <div className="priority-item-actions" style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                      {item.phone && (
                        <button
                          type="button"
                          onClick={() => handleCallClient(item.phone)}
                          title={`Call ${item.phone}`}
                          style={{
                            backgroundColor: '#ffffff',
                            color: '#0f172a',
                            border: '1px solid #cbd5e1',
                            borderRadius: 8,
                            padding: '6px 10px',
                            fontSize: 12,
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                          }}
                        >
                          <PhoneIcon size={12} color="#0f172a" />
                          <span>Call</span>
                        </button>
                      )}

                      {item.lead && (
                        <button
                          type="button"
                          onClick={() => openWhatsAppFlatsPickerForLead(item.lead!)}
                          style={{
                            backgroundColor: '#ecfdf5',
                            color: '#059669',
                            border: '1px solid #a7f3d0',
                            borderRadius: 8,
                            padding: '6px 11px',
                            fontSize: 12,
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                          }}
                        >
                          <WhatsAppIcon size={13} color="#059669" />
                          <span>Send Flats</span>
                        </button>
                      )}

                      {item.task && (
                        <button
                          type="button"
                          onClick={() => handleToggleTaskStatus(item.task!)}
                          style={{
                            backgroundColor: '#0f172a',
                            color: '#ffffff',
                            border: 'none',
                            borderRadius: 8,
                            padding: '6px 11px',
                            fontSize: 12,
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                          }}
                        >
                          <CheckIcon size={12} color="#ffffff" />
                          <span>Done</span>
                        </button>
                      )}

                      {item.visit && (
                        <button
                          type="button"
                          onClick={() => handleCompleteVisit(item.visit!.id)}
                          style={{
                            backgroundColor: '#2563eb',
                            color: '#ffffff',
                            border: 'none',
                            borderRadius: 8,
                            padding: '6px 11px',
                            fontSize: 12,
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                          }}
                        >
                          <CheckIcon size={12} color="#ffffff" />
                          <span>Complete</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* ── RIGHT COLUMN: VISITS SCHEDULE + FAST FLAT SHARE + OPS SHORTCUTS ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

          {/* Card 1: Visits Schedule */}
          <div style={{
            backgroundColor: '#ffffff',
            border: '1px solid var(--border)',
            borderRadius: 16,
            padding: '18px 20px',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h2 style={{ fontSize: 15.5, fontWeight: 800, color: '#0f172a', margin: 0 }}>
                {isTodayVisits ? "Today's Visits" : 'Next Scheduled Visits'}
              </h2>
              <Link
                href={isTodayVisits ? '/dashboard/site-visits?schedule=today' : '/dashboard/site-visits?schedule=upcoming'}
                style={{ fontSize: 12.5, fontWeight: 700, color: '#059669', textDecoration: 'none' }}
              >
                All visits →
              </Link>
            </div>

            {visits.length === 0 ? (
              <div style={{ padding: '16px 8px', textAlign: 'center', color: '#64748b', fontSize: 13 }}>
                <div style={{ marginBottom: 8 }}>No visits lined up right now.</div>
                <Link href="/dashboard/site-visits?new=true" style={{ color: '#059669', fontWeight: 700, textDecoration: 'none' }}>
                  + Schedule a Site Visit
                </Link>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {visits.slice(0, 4).map(v => {
                  const done = v.status === 'Completed';
                  return (
                    <div
                      key={v.id}
                      style={{
                        padding: '10px 12px',
                        borderRadius: 10,
                        border: '1px solid #f1f5f9',
                        backgroundColor: done ? '#f8fafc' : '#ffffff',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 10,
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 11.5, fontWeight: 700, color: done ? '#64748b' : '#2563eb' }}>
                          {v.timeSlot || v.slotTime || 'Time TBD'} {!isTodayVisits && v.date ? `• ${v.date}` : ''}
                        </div>
                        <div style={{
                          fontSize: 13.5,
                          fontWeight: 700,
                          color: '#0f172a',
                          textDecoration: done ? 'line-through' : 'none',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}>
                          {v.property || 'Scheduled Property'}
                        </div>
                        <div style={{ fontSize: 12, color: '#64748b' }}>
                          {v.client}{v.locality ? ` • ${v.locality}` : ''}
                        </div>
                      </div>

                      {!done && (
                        <div style={{ display: 'flex', gap: 5, flexShrink: 0 }}>
                          {v.clientPhone && (
                            <button
                              type="button"
                              onClick={() => handleCallClient(v.clientPhone)}
                              title={`Call ${v.client}`}
                              style={{
                                width: 30,
                                height: 30,
                                borderRadius: 8,
                                border: '1px solid #cbd5e1',
                                backgroundColor: '#ffffff',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                              }}
                            >
                              <PhoneIcon size={13} color="#0f172a" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleCompleteVisit(v.id)}
                            title="Mark Visit Done"
                            style={{
                              width: 30,
                              height: 30,
                              borderRadius: 8,
                              border: 'none',
                              backgroundColor: '#ecfdf5',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              cursor: 'pointer',
                            }}
                          >
                            <CheckIcon size={13} color="#059669" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Card 2: Quick Property Flyer Share */}
          <div style={{
            backgroundColor: '#ffffff',
            border: '1px solid var(--border)',
            borderRadius: 16,
            padding: '18px 20px',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h2 style={{ fontSize: 15.5, fontWeight: 800, color: '#0f172a', margin: 0 }}>
                Ready Inventory to Share
              </h2>
              <Link href="/dashboard/properties" style={{ fontSize: 12.5, fontWeight: 700, color: '#059669', textDecoration: 'none' }}>
                All ({properties.length}) →
              </Link>
            </div>

            {quickShareProperties.length === 0 ? (
              <div style={{ fontSize: 13, color: '#64748b', textAlign: 'center', padding: '12px 0' }}>
                Add properties to generate public links and flyers in 1 click.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {quickShareProperties.map(prop => (
                  <div
                    key={prop.id}
                    style={{
                      padding: '10px 12px',
                      borderRadius: 10,
                      border: '1px solid #f1f5f9',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{
                        fontSize: 13,
                        fontWeight: 700,
                        color: '#0f172a',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}>
                        {prop.title}
                      </div>
                      <div style={{ fontSize: 12, color: '#64748b' }}>
                        {prop.locality || prop.city || 'Location'} • {formatINR(prop.price)}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPropertyForShare(prop);
                        setShareModalOpen(true);
                      }}
                      title="Share public property link / flyer"
                      style={{
                        backgroundColor: '#f8fafc',
                        border: '1px solid #cbd5e1',
                        borderRadius: 8,
                        padding: '6px 10px',
                        fontSize: 12,
                        fontWeight: 700,
                        color: '#0f172a',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        flexShrink: 0,
                      }}
                    >
                      <ShareIcon size={12} color="#059669" />
                      <span>Share</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Card 3: Billing & Agreement Shortcuts */}
          <div style={{
            backgroundColor: '#ffffff',
            border: '1px solid var(--border)',
            borderRadius: 16,
            padding: '16px 18px',
          }}>
            <div style={{ fontSize: 13, fontWeight: 800, color: '#0f172a', marginBottom: 10 }}>
              Billing & Agreements
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <Link
                href="/dashboard/invoices"
                style={{
                  textDecoration: 'none',
                  padding: '10px 12px',
                  borderRadius: 10,
                  border: '1px solid #e2e8f0',
                  backgroundColor: '#f8fafc',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  fontSize: 12.5,
                  fontWeight: 700,
                  color: '#0f172a',
                }}
              >
                <ReceiptIcon size={15} color="#d97706" />
                <span>GST Invoices</span>
              </Link>
              <Link
                href="/dashboard/documents"
                style={{
                  textDecoration: 'none',
                  padding: '10px 12px',
                  borderRadius: 10,
                  border: '1px solid #e2e8f0',
                  backgroundColor: '#f8fafc',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  fontSize: 12.5,
                  fontWeight: 700,
                  color: '#0f172a',
                }}
              >
                <FileTextIcon size={15} color="#2563eb" />
                <span>Agreements</span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* ─── MULTI-PROPERTY WHATSAPP PICKER MODAL ────────────────────────────── */}
      <ClientPropertyShareModal
        isOpen={Boolean(shareRecipient)}
        onClose={() => setShareRecipient(null)}
        recipient={shareRecipient}
        availableProperties={properties as ShareablePropertyItem[]}
        onLinkedUpdate={(updatedProps, updatedPhone) => {
          if (!shareRecipient) return;
          setLeads(prev =>
            prev.map(l =>
              l.id === shareRecipient.id
                ? {
                    ...l,
                    linkedProperties: updatedProps,
                    ...(updatedPhone ? { phone: updatedPhone } : {}),
                  }
                : l
            )
          );
        }}
        onShareSuccess={msg => showToast(msg)}
      />

      {/* ─── SINGLE PROPERTY SHARE / FLYER MODAL ─────────────────────────────── */}
      {selectedPropertyForShare && (
        <ShareModal
          isOpen={shareModalOpen}
          onClose={() => {
            setShareModalOpen(false);
            setSelectedPropertyForShare(null);
          }}
          property={selectedPropertyForShare}
        />
      )}
    </div>
  );
}
