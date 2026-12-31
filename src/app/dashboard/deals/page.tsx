'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { formatINR, DEFAULT_DEAL_STAGES } from '@/lib/formatters';
import Link from 'next/link';
import { InfoTooltip } from '@/components/ui/InfoTooltip';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { Toast, ToastMessage } from '@/components/ui/Toast';
import { SearchableCombobox } from '@/components/ui/SearchableCombobox';
import { StatusSelect } from '@/components/ui/StatusSelect';
import { CustomSelect } from '@/components/ui/CustomSelect';
import { MultiPropertySelector } from '@/components/ui/MultiPropertySelector';
import { SearchBar } from '@/components/ui/SearchBar';
import { FilterTabs } from '@/components/ui/FilterTabs';
import { EmptyState } from '@/components/ui/EmptyState';
import { 
  EditIcon, 
  TrashIcon, 
  SearchIcon, 
  PlusIcon, 
  KeyIcon, 
  HomeIcon, 
  BuildingIcon, 
  ListIcon, 
  UserIcon,
  ClockIcon,
  BriefcaseIcon,
  ReceiptIcon
} from '@/components/icons/NavIcons';
import { RecordHistoryDrawer } from '@/components/ui/RecordHistoryDrawer';

interface Deal {
  id: string;
  title: string;
  clientName?: string;
  clientPhone?: string;
  propertyId?: string;
  propertyName?: string;
  properties?: string[];
  amount: number;
  stage: string;
  expectedCloseDate: string;
  dealType?: string;
  commissionRate?: string;
  commissionAmount?: number;
  coBrokerName?: string;
  coBrokerSplitPct?: number;
}

import { getStatusColorStyle } from '@/lib/theme';

function getStageColor(s: string) {
  const sc = getStatusColorStyle(s);
  return {
    border: sc.border,
    bg: sc.bg,
    badge: sc.text,
    badgeBg: sc.bg,
    bar: sc.dot
  };
}

export default function DealsPage() {
  const [data, setData] = useState<Deal[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [historyDeal, setHistoryDeal] = useState<Deal | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [stages, setStages] = useState<string[]>(DEFAULT_DEAL_STAGES);
  const [dealTypeFilter, setDealTypeFilter] = useState<'All' | 'Buy' | 'Rent'>('All');
  const [stageFilter, setStageFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [viewMode, setViewMode] = useState<'board' | 'list'>('board');

  const [clientsList, setClientsList] = useState<{name: string; phone?: string; email?: string; type?: string}[]>([]);
  const [propertiesList, setPropertiesList] = useState<{id?: string; title: string; locality?: string; city?: string; bhk?: string; price?: number; purpose?: string; listingType?: string; status?: string}[]>([]);

  const [editingDeal, setEditingDeal] = useState<Deal | null>(null);
  const [deletingDeal, setDeletingDeal] = useState<Deal | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  
  // Toast notification state
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const showToast = useCallback((type: 'success' | 'error' | 'info' | 'warning', message: string, title?: string) => {
    setToast({ id: Date.now().toString(), type, message, title });
  }, []);

  const [formData, setFormData] = useState({ 
    title: '', 
    clientName: '', 
    clientPhone: '',
    propertyName: '', 
    properties: [] as string[],
    amount: '', 
    dealType: 'Outright Sale', 
    stage: 'Negotiation',
    commissionRate: '2%',
    expectedCloseDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
    coBrokerName: '',
    coBrokerSplitPct: ''
  });

  const isDealRent = useCallback((d: Deal) => {
    const dt = (d.dealType || '').toLowerCase();
    const t = (d.title || '').toLowerCase();
    const p = (d.propertyName || '').toLowerCase();
    return dt.includes('rent') || dt.includes('lease') || t.includes('rent') || t.includes('lease') || p.includes('rent') || p.includes('lease');
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && showModal) setShowModal(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showModal]);

  useEffect(() => {
    // Check localStorage agency configs for instant sync
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('agentladders_agency_configs');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed.dealStages) && parsed.dealStages.length > 0) {
            setStages(parsed.dealStages);
          }
        }
      } catch {}
    }

    // Refresh agency configs from API
    fetch('/api/settings')
      .then(res => res.json())
      .then(settingsJson => {
        if (settingsJson.agency && Array.isArray(settingsJson.agency.dealStages) && settingsJson.agency.dealStages.length > 0) {
          setStages(settingsJson.agency.dealStages);
        }
      })
      .catch(() => {});

    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'agentladders_agency_configs' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed.dealStages) && parsed.dealStages.length > 0) setStages(parsed.dealStages);
        } catch {}
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      fetch('/api/deals').then(res => res.json()).catch(() => ({ deals: [] })),
      fetch('/api/leads').then(res => res.json()).catch(() => ({ leads: [] })),
      fetch('/api/clients').then(res => res.json()).catch(() => ({ clients: [] })),
      fetch('/api/properties').then(res => res.json()).catch(() => ({ properties: [] }))
    ]).then(([dealsJson, leadsJson, clientsJson, propsJson]) => {
      if (dealsJson.deals) setData(dealsJson.deals);
      const combinedClients = [
        ...(leadsJson.leads || []),
        ...(clientsJson?.clients || [])
      ];
      const uniqueClients = Array.from(new Map(combinedClients.map(c => [c.name, c])).values());
      setClientsList(uniqueClients);
      if (propsJson.properties) setPropertiesList(propsJson.properties);
    }).finally(() => setLoading(false));
  }, []);



  const handleMoveStage = useCallback(async (dealId: string, newStage: string) => {
    const targetDeal = data.find(d => d.id === dealId);
    setData(prev => prev.map(d => d.id === dealId ? { ...d, stage: newStage } : d));
    try {
      const res = await fetch('/api/deals', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: dealId, stage: newStage })
      });
      if (res.ok) {
        const matchedProp = propertiesList.find(p =>
          p.id && ((targetDeal?.propertyId && p.id === targetDeal.propertyId) ||
          (targetDeal?.propertyName && p.title?.trim().toLowerCase() === targetDeal.propertyName.trim().toLowerCase()))
        );
        if ((newStage === 'Closed Won' || newStage === 'Token Paid') && matchedProp?.id) {
          const nextPropStatus = newStage === 'Closed Won'
            ? (isDealRent(targetDeal!) ? 'Leased / Rented' : 'Sold Out')
            : 'Under Offer';
          fetch('/api/properties', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: matchedProp.id, status: nextPropStatus })
          }).catch(() => {});
          showToast('success', `Deal moved to "${newStage}" & "${matchedProp.title}" updated to ${nextPropStatus}.`, 'Pipeline Synced');
        } else {
          showToast('success', `Deal "${targetDeal?.title || 'Item'}" moved to stage "${newStage}".`, 'Stage Updated');
        }
      } else {
        showToast('error', 'Failed to update deal stage on server.', 'Update Failed');
      }
    } catch (err) {
      console.error('Failed to update deal stage', err);
      showToast('error', 'Network error while moving deal stage.', 'Network Error');
    }
  }, [data, showToast]);

  const allStagesList = useMemo(() => {
    return Array.from(new Set([...stages, 'Closed Won', 'Lost']));
  }, [stages]);

  const matchesDealStage = useCallback((d: Deal, targetStage: string) => {
    if (targetStage === 'All') return true;
    if (targetStage === 'Active') return !['Closed Won', 'Lost'].includes(d.stage);
    return d.stage === targetStage;
  }, []);

  const matchesDealType = useCallback((d: Deal, targetType: 'All' | 'Buy' | 'Rent') => {
    if (targetType === 'All') return true;
    const isRent = isDealRent(d);
    if (targetType === 'Rent') return isRent;
    if (targetType === 'Buy') return !isRent;
    return true;
  }, [isDealRent]);

  const matchesDealSearch = useCallback((d: Deal, q: string) => {
    if (!q) return true;
    return (
      d.title?.toLowerCase().includes(q) ||
      d.clientName?.toLowerCase().includes(q) ||
      d.propertyName?.toLowerCase().includes(q) ||
      (Array.isArray(d.properties) && d.properties.some(p => p.toLowerCase().includes(q)))
    );
  }, []);

  // Faceted Deal Type Counts (Context-aware based on current Stage filter and Search)
  const dealTypeCounts = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const dataForType = data.filter(d => {
      if (!matchesDealStage(d, stageFilter)) return false;
      if (!matchesDealSearch(d, q)) return false;
      return true;
    });

    let buy = 0;
    let rent = 0;
    for (const d of dataForType) {
      if (isDealRent(d)) rent++;
      else buy++;
    }
    return { all: dataForType.length, buy, rent };
  }, [data, stageFilter, searchQuery, matchesDealStage, matchesDealSearch, isDealRent]);

  // Faceted Stage Counts (Context-aware based on current Deal Type filter and Search)
  const stageCounts = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const dataForStage = data.filter(d => {
      if (!matchesDealType(d, dealTypeFilter)) return false;
      if (!matchesDealSearch(d, q)) return false;
      return true;
    });

    const counts: Record<string, number> = {
      all: dataForStage.length,
      active: dataForStage.filter(d => !['Closed Won', 'Lost'].includes(d.stage)).length
    };
    allStagesList.forEach(st => {
      counts[st] = dataForStage.filter(d => d.stage === st).length;
    });
    return counts;
  }, [data, dealTypeFilter, searchQuery, allStagesList, matchesDealType, matchesDealSearch]);

  const filteredDeals = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return data.filter(d => {
      if (!matchesDealType(d, dealTypeFilter)) return false;
      if (!matchesDealStage(d, stageFilter)) return false;
      if (!matchesDealSearch(d, q)) return false;
      return true;
    }).sort((a, b) => {
      if (sortBy === 'oldest') {
        return (a.id || '').localeCompare(b.id || '');
      } else if (sortBy === 'amount_desc') {
        return (b.amount || 0) - (a.amount || 0);
      } else if (sortBy === 'amount_asc') {
        return (a.amount || 0) - (b.amount || 0);
      } else if (sortBy === 'title_asc') {
        return (a.title || '').localeCompare(b.title || '');
      } else if (sortBy === 'client_asc') {
        return (a.clientName || '').localeCompare(b.clientName || '');
      } else if (sortBy === 'close_date') {
        return (a.expectedCloseDate || '').localeCompare(b.expectedCloseDate || '');
      }
      // default: newest
      return (b.id || '').localeCompare(a.id || '');
    });
  }, [data, dealTypeFilter, stageFilter, searchQuery, matchesDealType, matchesDealStage, matchesDealSearch, sortBy]);

  const columnsToDisplay = useMemo(() => {
    if (stageFilter === 'All') return stages;
    if (stageFilter === 'Active') return stages.filter(s => !['Closed Won', 'Lost'].includes(s));
    return [stageFilter];
  }, [stages, stageFilter]);

  // Calculate totals per stage in a single O(N) pass
  const { stageTotals, activePipelineValue, activeDealsCount } = useMemo(() => {
    const totals: Record<string, number> = {};
    for (const s of allStagesList) totals[s] = 0;
    let pipelineVal = 0;
    let activeCount = 0;

    for (const d of filteredDeals) {
      const amt = d.amount || 0;
      if (totals[d.stage] !== undefined) totals[d.stage] += amt;
      else totals[d.stage] = amt;

      if (!['Closed Won', 'Lost'].includes(d.stage)) {
        pipelineVal += amt;
        activeCount++;
      }
    }

    return { stageTotals: totals, activePipelineValue: pipelineVal, activeDealsCount: activeCount };
  }, [filteredDeals, allStagesList]);

  const handleOpenAdd = useCallback((prefill?: { client?: string; phone?: string; property?: string; purpose?: string }) => {
    setEditingDeal(null);
    const prop = prefill?.property || '';
    const client = prefill?.client || '';
    const isRentPrefill = (prefill?.purpose || '').toLowerCase() === 'rent';
    setFormData({ 
      title: client && prop ? `${client} — ${prop}` : (prop || ''), 
      clientName: client, 
      clientPhone: prefill?.phone || '',
      propertyName: prop, 
      properties: prop ? [prop] : [], 
      amount: '', 
      dealType: isRentPrefill ? 'Rental Lease' : 'Outright Sale', 
      stage: 'Negotiation',
      commissionRate: isRentPrefill ? '1 Month Rent' : '2%',
      expectedCloseDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
      coBrokerName: '',
      coBrokerSplitPct: ''
    });
    setShowModal(true);
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.search.includes('new=true')) {
      const params = new URLSearchParams(window.location.search);
      handleOpenAdd({
        client: params.get('client') || '',
        phone: params.get('phone') || '',
        property: params.get('property') || '',
        purpose: params.get('purpose') || ''
      });
    }
  }, [handleOpenAdd]);

  const handleOpenEdit = useCallback((deal: Deal) => {
    setEditingDeal(deal);
    const initialProps = Array.isArray(deal.properties) && deal.properties.length > 0
      ? deal.properties
      : (deal.propertyName ? [deal.propertyName] : []);
    setFormData({
      title: deal.title || '',
      clientName: deal.clientName || '',
      clientPhone: deal.clientPhone || '',
      propertyName: deal.propertyName || '',
      properties: initialProps,
      amount: deal.amount !== undefined ? deal.amount.toString() : '',
      dealType: deal.dealType || 'Outright Sale',
      stage: deal.stage || 'Negotiation',
      commissionRate: deal.commissionRate || '2%',
      expectedCloseDate: (deal.expectedCloseDate || '').slice(0, 10) || new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
      coBrokerName: deal.coBrokerName || '',
      coBrokerSplitPct: deal.coBrokerSplitPct !== undefined ? String(deal.coBrokerSplitPct) : ''
    });
    setShowModal(true);
  }, []);

  const handleConfirmDelete = useCallback(async () => {
    if (!deletingDeal) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/deals?id=${encodeURIComponent(deletingDeal.id)}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        setData(prev => prev.filter(d => d.id !== deletingDeal.id));
        if (editingDeal?.id === deletingDeal.id) {
          setShowModal(false);
          setEditingDeal(null);
        }
        showToast('success', `Deal "${deletingDeal.title}" deleted successfully.`, 'Deal Deleted');
      } else {
        const err = await res.json().catch(() => ({}));
        showToast('error', err.error || 'Failed to delete deal.', 'Delete Failed');
      }
    } catch (e) {
      console.error(e);
      showToast('error', 'Network error while attempting to delete deal.', 'Network Error');
    } finally {
      setIsDeleting(false);
      setDeletingDeal(null);
    }
  }, [deletingDeal, editingDeal, showToast]);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.title?.trim() || formData.title.trim().length < 2) {
      showToast('error', 'Please enter a deal title / mandate name (at least 2 characters).', 'Title Required');
      return;
    }
    if (!formData.clientName?.trim()) {
      showToast('error', 'Please select or enter a client name for this deal.', 'Client Required');
      return;
    }
    const amt = parseFloat(formData.amount);
    if (isNaN(amt) || amt <= 0) {
      showToast('error', 'Please enter a valid deal / transaction value greater than ₹0.', 'Amount Required');
      return;
    }
    if (!formData.stage?.trim()) {
      showToast('error', 'Please select a pipeline stage for this deal.', 'Stage Required');
      return;
    }

    setIsSubmitting(true);
    try {
      const primaryProperty = formData.properties[0] || formData.propertyName || '';
      const matchedProp = propertiesList.find(p => p.title?.trim().toLowerCase() === primaryProperty.trim().toLowerCase());
      const pctMatch = formData.commissionRate.match(/(\d+(?:\.\d+)?)\s*%/);
      const computedCommission = pctMatch ? Math.round((amt * parseFloat(pctMatch[1])) / 100) : undefined;
      const payload = {
        ...(editingDeal ? { id: editingDeal.id } : {}),
        ...formData,
        propertyId: matchedProp?.id || editingDeal?.propertyId || '',
        propertyName: primaryProperty,
        properties: formData.properties,
        amount: parseFloat(formData.amount) || 0,
        commissionAmount: computedCommission,
        coBrokerSplitPct: formData.coBrokerSplitPct !== '' ? Math.min(100, Math.max(0, Number(formData.coBrokerSplitPct) || 0)) : undefined
      };
      const method = editingDeal ? 'PUT' : 'POST';
      const res = await fetch('/api/deals', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        const created = json.deal || json;
        setData(prev => [created, ...prev.filter(d => d.id !== created.id)]);
        setShowModal(false);
        setEditingDeal(null);
        setFormData({ 
          title: '', 
          clientName: '', 
          clientPhone: '',
          propertyName: '', 
          properties: [], 
          amount: '', 
          dealType: 'Outright Sale', 
          stage: 'Negotiation',
          commissionRate: '2%',
          expectedCloseDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
          coBrokerName: '',
          coBrokerSplitPct: ''
        });
        showToast('success', editingDeal ? `Deal "${formData.title}" updated successfully!` : `Deal "${formData.title}" added to pipeline!`, editingDeal ? 'Deal Updated' : 'Deal Created');
        fetch('/api/deals').then(r => r.json()).then(j => { if (j.deals) setData(j.deals); });
      } else {
        showToast('error', json.error || 'Failed to save deal. Please verify amounts and fields.', 'Save Failed');
      }
    } catch (err) {
      console.error(err);
      showToast('error', 'Network error occurred while saving deal.', 'Network Error');
    } finally {
      setIsSubmitting(false);
    }
  }, [formData, editingDeal, showToast]);

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', flexDirection: 'column', gap: 12 }}>
        <div style={{ width: 36, height: 36, border: '3px solid #e2e8f0', borderTopColor: 'var(--primary)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        <span style={{ color: '#64748b', fontSize: 14 }}>Loading pipeline...</span>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  return (
    <>
      {/* Slide-over Drawer for Creating / Editing Deal */}
      {showModal && (
        <div onClick={() => setShowModal(false)} style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 9999, display: 'flex', justifyContent: 'flex-end' }}>
          <div onClick={e => e.stopPropagation()} className="responsive-drawer animate-enter" style={{ backgroundColor: '#fff', overflowY: 'auto', display: 'flex', flexDirection: 'column', height: '100dvh', maxHeight: '100dvh', boxShadow: '-4px 0 15px rgba(0,0,0,0.1)' }}>
            <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'sticky', top: 0, backgroundColor: '#fff', zIndex: 10 }}>
              <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 8 }}>
                {editingDeal ? 'Edit Deal' : 'Create Deal'} <InfoTooltip text="Log a new transaction or edit deal stages." />
              </h2>
              <button onClick={() => setShowModal(false)} style={{ background: 'none', border: 'none', fontSize: 24, color: '#94a3b8', cursor: 'pointer' }}>&times;</button>
            </div>
            
            <form onSubmit={handleSubmit} style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: 24 }}>
              
              {/* Primary Status / Pipeline Stage Field (First / Top Field) */}
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 6 }}>
                  Deal Status / Pipeline Stage *
                </label>
                <StatusSelect
                  value={formData.stage}
                  onChange={(newStage) => setFormData(prev => ({ ...prev, stage: newStage }))}
                  options={Array.from(new Set([...stages, 'Closed Won', 'Lost']))}
                  placeholder="Select Pipeline Stage..."
                  variant="form"
                />
              </div>
              
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 6 }}>Deal Title *</label>
                <input required value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} style={{ width: '100%', padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8, fontSize: 14, outline: 'none' }} placeholder="e.g. 3BHK Lodha - Rahul" />
              </div>

              <div>
                <SearchableCombobox
                  label="Client Name & Phone Number"
                  required
                  value={formData.clientName}
                  placeholder="Select or search client by name or phone..."
                  searchPlaceholder="Type client name or phone (e.g. 98200...)"
                  options={clientsList.map(c => ({
                    value: c.name,
                    label: c.name,
                    sublabel: c.phone || 'No Phone',
                    badge: c.type || (c as any).leadPurpose || (c as any).status || 'Client'
                  }))}
                  onChange={(val) => {
                    setFormData(prev => ({ ...prev, clientName: val }));
                  }}
                  onAddNew={() => {
                    window.location.href = '/dashboard/leads?new=true';
                  }}
                  addNewLabel="+ Add New Client / Inquiry..."
                />
              </div>

              <div>
                <MultiPropertySelector
                  label="Property Assets in Deal"
                  required
                  itemPrefix="Property"
                  itemBadgeLabel="Properties in Deal"
                  addFirstLabel="Select Property Asset for Deal"
                  addMoreLabel="+ Add Another Property to this Deal"
                  selectActionLabel="+ Select"
                  availableProperties={propertiesList.map(p => ({
                    title: p.title,
                    locality: p.locality,
                    bhk: p.bhk,
                    price: p.price,
                    purpose: p.purpose
                  }))}
                  selectedProperties={formData.properties}
                  onChange={(newProps) => {
                    const firstProp = newProps[0] || '';
                    const matched = propertiesList.find(p => p.title === firstProp);
                    const isRent = (matched && ((matched as any).purpose === 'For Rent' || (matched as any).listingType === 'For Rent')) || firstProp.toLowerCase().includes('rent') || firstProp.toLowerCase().includes('lease');
                    
                    let totalEstimatedPrice = 0;
                    newProps.forEach(pt => {
                      const match = propertiesList.find(p => p.title === pt);
                      if (match?.price) totalEstimatedPrice += match.price;
                    });

                    setFormData(prev => ({
                      ...prev,
                      properties: newProps,
                      propertyName: firstProp,
                      dealType: newProps.length > 0 ? (isRent ? 'Rental Lease' : 'Outright Sale') : prev.dealType,
                      amount: totalEstimatedPrice > 0 && (!prev.amount || prev.amount === '0') ? totalEstimatedPrice.toString() : prev.amount
                    }));
                  }}
                  onAddNewProperty={() => {
                    window.location.href = '/dashboard/properties?new=true';
                  }}
                />
              </div>

              <div className="responsive-grid-2">
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 6 }}>Deal Type</label>
                  <CustomSelect 
                    value={formData.dealType} 
                    onChange={val => setFormData({...formData, dealType: val})}
                    placeholder="Select Deal Type..."
                    options={[
                      { value: 'Outright Sale', label: 'Outright Sale (Buy)' },
                      { value: 'Rental Lease', label: 'Rental / Lease' },
                      { value: 'Builder CP Booking', label: 'Builder CP Booking' }
                    ]}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 6 }}>Deal Value (₹) *</label>
                  <input required type="number" value={formData.amount} onChange={e => setFormData({...formData, amount: e.target.value})} style={{ width: '100%', padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8, fontSize: 14, outline: 'none' }} placeholder="e.g. 5000000" />
                </div>
              </div>

              <div className="responsive-grid-2">
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 6 }}>Brokerage / Commission Rate</label>
                  <input type="text" value={formData.commissionRate} onChange={e => setFormData({...formData, commissionRate: e.target.value})} style={{ width: '100%', padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8, fontSize: 14, outline: 'none' }} placeholder="e.g. 2% or ₹1.5 Lakh" />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 6 }}>Expected Close Date</label>
                  <input type="date" value={formData.expectedCloseDate} onChange={e => setFormData({...formData, expectedCloseDate: e.target.value})} style={{ width: '100%', padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8, fontSize: 14, outline: 'none' }} />
                </div>
              </div>

              <div className="responsive-grid-2">
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 6 }}>Co-Broker / Channel Partner (Optional)</label>
                  <input type="text" value={formData.coBrokerName} onChange={e => setFormData({...formData, coBrokerName: e.target.value})} style={{ width: '100%', padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8, fontSize: 14, outline: 'none' }} placeholder="e.g. Sharma Estates (50/50)" />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 6 }}>Co-Broker Split (%)</label>
                  <input type="number" min={0} max={100} value={formData.coBrokerSplitPct} onChange={e => setFormData({...formData, coBrokerSplitPct: e.target.value})} style={{ width: '100%', padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8, fontSize: 14, outline: 'none' }} placeholder="e.g. 50" />
                </div>
              </div>

              <div className="form-sticky-footer" style={{ position: 'sticky', bottom: 0, backgroundColor: '#fff', padding: '14px 20px max(20px, env(safe-area-inset-bottom, 20px))', borderTop: '1px solid var(--border)', zIndex: 40, boxShadow: '0 -4px 16px rgba(0,0,0,0.08)', margin: 'auto -24px -24px -24px' }}>
                {editingDeal && (
                  <button
                    type="button"
                    onClick={() => setDeletingDeal(editingDeal)}
                    style={{
                      padding: '12px 16px',
                      backgroundColor: '#fee2e2',
                      color: '#dc2626',
                      border: '1px solid #fecaca',
                      borderRadius: 8,
                      fontSize: 14,
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6
                    }}
                  >
                    <TrashIcon size={14} color="#dc2626" />
                    <span>Delete</span>
                  </button>
                )}
                <button type="button" onClick={() => setShowModal(false)} style={{ flex: 1, padding: '12px', backgroundColor: '#f1f5f9', color: '#475569', border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>
                  Cancel
                </button>
                <button type="submit" disabled={isSubmitting} style={{ flex: 2, padding: '12px', backgroundColor: 'var(--primary)', color: '#fff', border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 700, cursor: 'pointer' }}>
                  {isSubmitting ? (editingDeal ? 'Updating...' : 'Saving...') : (editingDeal ? 'Update Deal' : 'Save Deal')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="dashboard-page-container animate-enter" style={{ maxWidth: '100%' }}>

      {/* Header */}
      <div className="responsive-header">
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', margin: 0, letterSpacing: '-0.5px', display: 'flex', alignItems: 'center' }}>
            Deals Pipeline <InfoTooltip text="Track and manage active transactions visually across the sales lifecycle." />
          </h1>
          <p style={{ color: '#64748b', margin: '4px 0 0', fontSize: 13.5, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span>{data.length} deals total</span>
            <span>•</span>
            <span style={{ fontWeight: 700, color: '#0f172a' }}>{filteredDeals.length} shown</span>
            <span>•</span>
            <span>Pipeline Value: <strong style={{ color: 'var(--primary)', fontSize: 14 }}>{formatINR(activePipelineValue)}</strong></span>
            {(dealTypeFilter !== 'All' || stageFilter !== 'All' || searchQuery) && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: 12, color: 'var(--primary-text, var(--primary, #059669))', backgroundColor: 'var(--primary-light, #ecfdf5)', border: '1px solid rgba(var(--primary-rgb, 5, 150, 105), 0.25)', padding: '1px 8px', borderRadius: 10, fontWeight: 600 }}>
                  Filtered: {[
                    dealTypeFilter !== 'All' ? (dealTypeFilter === 'Buy' ? 'Sale / Buy' : 'Rental / Lease') : null,
                    stageFilter !== 'All' ? stageFilter : null,
                    searchQuery ? `"${searchQuery}"` : null
                  ].filter(Boolean).join(' + ')}
                </span>
                <button
                  type="button"
                  onClick={() => { setDealTypeFilter('All'); setStageFilter('All'); setSearchQuery(''); }}
                  style={{ background: 'none', border: 'none', color: '#dc2626', fontSize: 12, fontWeight: 600, cursor: 'pointer', padding: 0, textDecoration: 'underline' }}
                >
                  Clear filters
                </button>
              </span>
            )}
          </p>
        </div>
        <div className="responsive-header-action-row">
          <div className="segmented-view-control">
            <button
              type="button"
              onClick={() => setViewMode('board')}
              style={{
                padding: '6px 14px',
                borderRadius: '7px',
                border: 'none',
                fontSize: '12.5px',
                fontWeight: viewMode === 'board' ? 700 : 500,
                backgroundColor: viewMode === 'board' ? 'var(--primary)' : 'transparent',
                color: viewMode === 'board' ? '#ffffff' : '#64748b',
                boxShadow: viewMode === 'board' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 5
              }}
            >
              <BriefcaseIcon size={14} color="currentColor" />
              <span>Kanban Board</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              style={{
                padding: '6px 14px',
                borderRadius: '7px',
                border: 'none',
                fontSize: '12.5px',
                fontWeight: viewMode === 'list' ? 700 : 500,
                backgroundColor: viewMode === 'list' ? 'var(--primary)' : 'transparent',
                color: viewMode === 'list' ? '#ffffff' : '#64748b',
                boxShadow: viewMode === 'list' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 5
              }}
            >
              <ListIcon size={14} color="currentColor" />
              <span>List View</span>
            </button>
          </div>

          <button 
            onClick={() => handleOpenAdd()}
            style={{
              backgroundColor: 'var(--primary)', color: '#fff', border: 'none', borderRadius: 9, padding: '10px 18px',
              fontSize: 13.5, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 7,
              boxShadow: '0 4px 12px rgba(var(--primary-rgb), 0.25)', transition: 'transform 0.15s ease',
            }}
            onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'var(--primary-dark)')}
            onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'var(--primary)')}
          >
            <PlusIcon size={16} color="#fff" strokeWidth={2.5} />
            <span>Create Deal</span>
          </button>
        </div>
      </div>

      {/* Unified Compact Filter Bar Card */}
      <div className="unified-filter-card">
        {/* Row 1: Segmented Deal Type Switch + Search + Sort */}
        <div className="unified-filter-row-top">
          <FilterTabs
            variant="segmented"
            size="sm"
            tabs={[
              { id: 'All', label: 'All Deals', count: dealTypeCounts.all, icon: <ListIcon size={13} /> },
              { id: 'Buy', label: 'Buy / Sale', count: dealTypeCounts.buy, icon: <HomeIcon size={13} /> },
              { id: 'Rent', label: 'Rent / Lease', count: dealTypeCounts.rent, icon: <KeyIcon size={13} /> }
            ]}
            activeTab={dealTypeFilter}
            onChange={(tabId) => setDealTypeFilter(tabId as any)}
          />

          <div className="unified-filter-controls">
            <SearchBar
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder="Search deals, clients, properties..."
              maxWidth={240}
            />

            <CustomSelect
              value={sortBy}
              onChange={setSortBy}
              variant="filter"
              size="sm"
              align="right"
              options={[
                { value: 'newest', label: 'Sort: Newest First' },
                { value: 'oldest', label: 'Sort: Oldest First' },
                { value: 'amount_desc', label: 'Deal Value: High → Low' },
                { value: 'amount_asc', label: 'Deal Value: Low → High' },
                { value: 'title_asc', label: 'Deal Name (A → Z)' },
                { value: 'client_asc', label: 'Client Name (A → Z)' },
                { value: 'close_date', label: 'Expected Close Date' }
              ]}
            />
          </div>
        </div>

        {/* Row 2: Deal Stage Filter Pills in a Compact Horizontal Strip */}
        <div className="unified-filter-row-bottom">
          <FilterTabs
            label="Stage:"
            size="sm"
            useStatusColors={true}
            tabs={[
              { id: 'All', label: 'All Stages', count: stageCounts.all },
              { id: 'Active', label: 'Active Pipeline', count: stageCounts.active },
              ...allStagesList.map(s => ({
                id: s,
                label: s,
                count: stageCounts[s] ?? 0
              }))
            ]}
            activeTab={stageFilter}
            onChange={(tabId) => setStageFilter(tabId)}
          />
        </div>
      </div>

      {/* View Result Summary */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
        <div style={{ fontSize: 12.5, fontWeight: 600, color: '#64748b' }}>
          Showing <span style={{ color: '#0f172a', fontWeight: 700 }}>{filteredDeals.length}</span> {filteredDeals.length === 1 ? 'deal' : 'deals'}
        </div>
      </div>

      {/* Kanban Board View */}
      {viewMode === 'board' && (
        <div className="touch-scroll-container kanban-snap-container" style={{ display: 'flex', gap: 16, overflowX: 'auto', WebkitOverflowScrolling: 'touch', paddingBottom: 24 }}>
          {columnsToDisplay.map(stage => {
            const stageDeals = filteredDeals.filter(d => d.stage === stage);
            const colors = getStageColor(stage);
            
            return (
              <div 
                key={stage} 
                className="kanban-snap-lane"
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const dealId = e.dataTransfer.getData('text/plain');
                  if (dealId) {
                    handleMoveStage(dealId, stage);
                  }
                }}
                style={{
                  flex: '0 0 min(310px, 86vw)',
                  backgroundColor: '#f8fafc',
                  border: `1px solid ${colors.border}`,
                  borderRadius: 12,
                  display: 'flex', flexDirection: 'column',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.02)',
                  transition: 'background-color 0.2s ease'
                }}
              >
                
                {/* Stage Header */}
                <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border)', backgroundColor: '#fff', borderRadius: '12px 12px 0 0', position: 'relative', overflow: 'hidden' }}>
                  <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 4, backgroundColor: colors.bar }} />
                  
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, marginTop: 2 }}>
                    <h3 style={{ fontSize: 13, fontWeight: 800, color: '#0f172a', margin: 0, textTransform: 'uppercase', letterSpacing: '0.04em' }}>{stage}</h3>
                    <span style={{ backgroundColor: colors.badgeBg, color: colors.badge, fontSize: 11.5, fontWeight: 700, padding: '2px 8px', borderRadius: 12 }}>
                      {stageDeals.length}
                    </span>
                  </div>
                  
                  <div style={{ fontSize: 17, fontWeight: 800, color: '#0f172a', letterSpacing: '-0.4px' }}>
                    {formatINR(stageTotals[stage])}
                  </div>
                </div>

                {/* Stage Body */}
                <div style={{ padding: '12px', overflowY: 'auto', flex: 1, minWidth: 0, width: '100%', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {stageDeals.map(deal => (
                    <div 
                      key={deal.id} 
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData('text/plain', deal.id);
                        e.currentTarget.style.opacity = '0.5';
                      }}
                      onDragEnd={(e) => {
                        e.currentTarget.style.opacity = '1';
                      }}
                      onClick={() => handleOpenEdit(deal)}
                      style={{
                        backgroundColor: '#fff',
                        border: '1px solid var(--border)',
                        borderRadius: 10,
                        padding: '14px',
                        width: '100%',
                        maxWidth: '100%',
                        minWidth: 0,
                        boxSizing: 'border-box',
                        overflow: 'hidden',
                        boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
                        cursor: 'pointer',
                        transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                        userSelect: 'none'
                      }}
                      onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 6px 14px rgba(0,0,0,0.06)'; }}
                      onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = '0 2px 6px rgba(0,0,0,0.03)'; }}
                    >
                      {/* Top Row: Deal Title & Type Tag */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 8, marginBottom: 8, minWidth: 0 }}>
                        <div style={{ fontSize: 13.5, fontWeight: 700, color: '#0f172a', lineHeight: 1.35, flex: '1 1 140px', minWidth: 0, wordBreak: 'break-word' }}>
                          {deal.title}
                        </div>
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          padding: '2px 7px',
                          borderRadius: 6,
                          fontSize: 10.5,
                          fontWeight: 700,
                          backgroundColor: isDealRent(deal) ? '#f3e8ff' : '#eff6ff',
                          color: isDealRent(deal) ? '#7e22ce' : '#1d4ed8',
                          border: `1px solid ${isDealRent(deal) ? '#d8b4fe' : '#bfdbfe'}`,
                          whiteSpace: 'nowrap',
                          flexShrink: 0
                        }}>
                          {isDealRent(deal) ? <KeyIcon size={11} color="currentColor" /> : <HomeIcon size={11} color="currentColor" />}
                          <span>{isDealRent(deal) ? 'Rental' : 'Sale'}</span>
                        </span>
                      </div>
                      
                      {/* Big Deal Value */}
                      <div style={{ fontSize: 17, fontWeight: 800, color: 'var(--primary, #059669)', marginBottom: 10, letterSpacing: '-0.4px' }}>
                        {formatINR(deal.amount)}
                      </div>
                      
                      {/* Client & Property Details */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 12, minWidth: 0, width: '100%' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#475569', fontWeight: 600, minWidth: 0, maxWidth: '100%' }}>
                          <UserIcon size={13} color="#94a3b8" />
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0, flex: 1 }}>{deal.clientName || 'Unnamed Client'}</span>
                        </div>
                        {Array.isArray(deal.properties) && deal.properties.length > 1 ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0, width: '100%' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#475569', fontWeight: 700 }}>
                              <BuildingIcon size={13} color="var(--primary, #059669)" />
                              <span>{deal.properties.length} Properties in Deal:</span>
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 2, paddingLeft: 18, minWidth: 0, width: '100%', boxSizing: 'border-box' }}>
                              {deal.properties.map((prop, idx) => (
                                <div key={idx} style={{ fontSize: 11.5, color: '#0f172a', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 5, minWidth: 0, maxWidth: '100%' }}>
                                  <span style={{ width: 4, height: 4, borderRadius: '50%', backgroundColor: 'var(--primary, #059669)', flexShrink: 0 }} />
                                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0, flex: 1 }}>{prop}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        ) : (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#475569', fontWeight: 600, minWidth: 0, maxWidth: '100%' }}>
                            <BuildingIcon size={13} color="#94a3b8" />
                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0, flex: 1 }}>
                              {deal.propertyName || (Array.isArray(deal.properties) && deal.properties[0]) || 'No Property Assigned'}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Card Footer: Expected Close & Action Buttons */}
                      <div style={{ paddingTop: 10, borderTop: '1px solid #f1f5f9', display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11 }}>
                          <span style={{ fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase' }}>Expected Close:</span>
                          <span style={{ fontWeight: 700, color: '#334155' }}>
                            {new Date(deal.expectedCloseDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                          </span>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' }} onClick={e => e.stopPropagation()}>
                          <StatusSelect
                            value={deal.stage}
                            onChange={(newStage) => handleMoveStage(deal.id, newStage)}
                            options={Array.from(new Set([...stages, 'Closed Won', 'Lost']))}
                            variant="pill"
                            size="sm"
                          />

                          <div style={{ display: 'flex', gap: 5, flexShrink: 0, flexWrap: 'wrap' }}>
                            <Link
                              href={`/dashboard/invoices?new=true&client=${encodeURIComponent(deal.clientName || '')}&phone=${encodeURIComponent(deal.clientPhone || '')}&amount=${encodeURIComponent(String(deal.commissionAmount || Math.round((deal.amount || 0) * 0.02)))}&dealRef=${encodeURIComponent(deal.title || '')}`}
                              onClick={e => e.stopPropagation()}
                              title="Generate GST Brokerage Invoice for this Deal"
                              style={{ fontSize: 12, fontWeight: 600, padding: '5px 9px', borderRadius: 7, border: '1px solid #bbf7d0', backgroundColor: '#ecfdf5', color: '#15803d', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                            >
                              <ReceiptIcon size={12} color="#15803d" />
                              <span>Invoice</span>
                            </Link>
                            <button
                              type="button"
                              onClick={() => setHistoryDeal(deal)}
                              title="View Deal Event History"
                              style={{ fontSize: 12, fontWeight: 600, padding: '5px 9px', borderRadius: 7, border: '1px solid #e2e8f0', backgroundColor: '#f8fafc', color: '#334155', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                            >
                              <ClockIcon size={12} color="#475569" />
                              <span>History</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(deal)}
                              style={{ fontSize: 12, fontWeight: 600, padding: '5px 9px', borderRadius: 7, border: '1px solid #e2e8f0', backgroundColor: '#ffffff', color: '#334155', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                            >
                              <EditIcon size={12} color="#475569" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingDeal(deal)}
                              style={{ fontSize: 12, fontWeight: 600, padding: '5px 9px', borderRadius: 7, border: '1px solid #fecdd3', backgroundColor: '#fff1f2', color: '#dc2626', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                            >
                              <TrashIcon size={12} color="#dc2626" />
                              <span>Delete</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  {stageDeals.length === 0 && (
                    <div style={{ textAlign: 'center', padding: '24px 10px', color: '#94a3b8', fontSize: 12.5, border: '1px dashed #cbd5e1', borderRadius: 8, backgroundColor: 'transparent' }}>
                      No deals in {stage}
                    </div>
                  )}
                </div>

              </div>
            );
          })}
        </div>
      )}

      {/* List Feed View (Mobile & Desktop Ergonomic List) */}
      {viewMode === 'list' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 14, paddingBottom: 24 }}>
          {filteredDeals.map(deal => {
            const colors = getStageColor(deal.stage);
            return (
              <div
                key={deal.id}
                onClick={() => handleOpenEdit(deal)}
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid var(--border)',
                  borderLeft: `4px solid ${colors.bar}`,
                  borderRadius: 12,
                  padding: '16px',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.02)',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10
                }}
              >
                {/* Header: Stage badge + Type pill */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ backgroundColor: colors.badgeBg, color: colors.badge, fontSize: 11.5, fontWeight: 800, padding: '3px 8px', borderRadius: 8, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    {deal.stage}
                  </span>
                  <span style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    padding: '2px 8px',
                    borderRadius: 6,
                    fontSize: 10.5,
                    fontWeight: 700,
                    backgroundColor: isDealRent(deal) ? '#f3e8ff' : '#eff6ff',
                    color: isDealRent(deal) ? '#7e22ce' : '#1d4ed8',
                    border: `1px solid ${isDealRent(deal) ? '#d8b4fe' : '#bfdbfe'}`
                  }}>
                    {isDealRent(deal) ? <KeyIcon size={11} color="currentColor" /> : <HomeIcon size={11} color="currentColor" />}
                    <span>{isDealRent(deal) ? 'Rental' : 'Sale'}</span>
                  </span>
                </div>

                {/* Deal Title & Amount */}
                <div>
                  <h4 style={{ fontSize: 15, fontWeight: 800, color: '#0f172a', margin: '0 0 4px 0', lineHeight: 1.35 }}>
                    {deal.title}
                  </h4>
                  <div style={{ fontSize: 18, fontWeight: 900, color: 'var(--primary, #059669)' }}>
                    {formatINR(deal.amount)}
                  </div>
                </div>

                {/* Client & Property Details */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12.5, color: '#475569', fontWeight: 600 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <UserIcon size={13} color="#94a3b8" />
                    <span>{deal.clientName || 'Unnamed Client'}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <BuildingIcon size={13} color="#94a3b8" />
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {deal.propertyName || (deal.properties && deal.properties[0]) || 'No Property Assigned'}
                    </span>
                  </div>
                </div>

                {/* Footer Bar: Close Date & Actions */}
                <div style={{ paddingTop: 10, borderTop: '1px solid #f1f5f9', display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11.5 }}>
                    <span style={{ fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase' }}>Expected Close:</span>
                    <span style={{ fontWeight: 700, color: '#0f172a' }}>
                      {new Date(deal.expectedCloseDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' }} onClick={e => e.stopPropagation()}>
                    <StatusSelect
                      value={deal.stage}
                      onChange={(newStage) => handleMoveStage(deal.id, newStage)}
                      options={Array.from(new Set([...stages, 'Closed Won', 'Lost']))}
                      variant="pill"
                      size="sm"
                    />

                    <div style={{ display: 'flex', gap: 6, flexShrink: 0, flexWrap: 'wrap' }}>
                      <Link
                        href={`/dashboard/invoices?new=true&client=${encodeURIComponent(deal.clientName || '')}&phone=${encodeURIComponent(deal.clientPhone || '')}&amount=${encodeURIComponent(String(deal.commissionAmount || Math.round((deal.amount || 0) * 0.02)))}&dealRef=${encodeURIComponent(deal.title || '')}`}
                        onClick={e => e.stopPropagation()}
                        title="Generate GST Brokerage Invoice for this Deal"
                        style={{ fontSize: 12, fontWeight: 600, padding: '5px 10px', borderRadius: 7, border: '1px solid #bbf7d0', backgroundColor: '#ecfdf5', color: '#15803d', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                      >
                        <ReceiptIcon size={12} color="#15803d" />
                        <span>Invoice</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => setHistoryDeal(deal)}
                        title="View Deal Event History"
                        style={{ fontSize: 12, fontWeight: 600, padding: '5px 10px', borderRadius: 7, border: '1px solid #e2e8f0', backgroundColor: '#f8fafc', color: '#334155', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                      >
                        <ClockIcon size={12} color="#475569" />
                        <span>History</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(deal)}
                        style={{ fontSize: 12, fontWeight: 600, padding: '5px 10px', borderRadius: 7, border: '1px solid #e2e8f0', backgroundColor: '#ffffff', color: '#334155', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                      >
                        <EditIcon size={12} color="#475569" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingDeal(deal)}
                        style={{ fontSize: 12, fontWeight: 600, padding: '5px 10px', borderRadius: 7, border: '1px solid #fecdd3', backgroundColor: '#fff1f2', color: '#dc2626', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                      >
                        <TrashIcon size={12} color="#dc2626" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          {filteredDeals.length === 0 && (
            <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '40px 20px', backgroundColor: '#ffffff', borderRadius: 12, border: '1px dashed #cbd5e1', color: '#64748b' }}>
              <div style={{ fontSize: 16, fontWeight: 700, color: '#0f172a', marginBottom: 4 }}>No deals found</div>
              <p style={{ margin: 0, fontSize: 13 }}>Try adjusting your filters or search query.</p>
            </div>
          )}
        </div>
      )}
    </div>

      {/* Delete Confirmation Modal */}
      {deletingDeal && (
        <ConfirmModal
          isOpen={!!deletingDeal}
          title="Delete Deal?"
          message={
            <div>
              Are you sure you want to delete the deal <strong>{deletingDeal.title}</strong>?
              <div style={{ marginTop: 8, fontSize: 12.5, color: '#64748b' }}>
                This deal value ({formatINR(deletingDeal.amount)}) and transaction record will be permanently removed.
              </div>
            </div>
          }
          confirmText="Yes, Delete Deal"
          cancelText="Cancel"
          danger
          isLoading={isDeleting}
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeletingDeal(null)}
        />
      )}

      {/* Record Event History Drawer */}
      {historyDeal && (
        <RecordHistoryDrawer
          isOpen={!!historyDeal}
          onClose={() => setHistoryDeal(null)}
          entityType="Deal"
          entityId={historyDeal.id}
          entityTitle={historyDeal.title}
        />
      )}

      {/* Global Action Feedback Toast */}
      {toast && <Toast toast={toast} onClose={() => setToast(null)} />}
    </>
  );
}
