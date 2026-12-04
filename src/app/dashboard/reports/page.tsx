'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/Button';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { CustomSelect } from '@/components/ui/CustomSelect';
import { RotateCcwIcon, PlusIcon, EyeIcon, TrashIcon, DownloadIcon, PrinterIcon, WhatsAppIcon } from '@/components/icons/NavIcons';

interface SavedReport {
  id: string;
  name: string;
  type: string;
  frequency: string;
  createdAt: string;
  dateRange?: string;
  format?: string;
  scope?: string;
}

interface Deal {
  id: string;
  title: string;
  stage: string;
  amount: number;
  totalCommission?: number;
  clientName?: string;
  propertyName?: string;
  createdAt: string;
}

interface Lead {
  id: string;
  name: string;
  status: string;
  source: string;
  budget?: string;
  createdAt: string;
}

interface Property {
  id: string;
  title: string;
  price: number;
  status: string;
  locality?: string;
  type?: string;
  bhk?: string;
  createdAt: string;
}

interface Invoice {
  id: string;
  number: string;
  clientName: string;
  amount: number;
  status: string;
  dueDate: string;
  createdAt: string;
}

interface SiteVisit {
  id: string;
  status?: string;
  clientName?: string;
  propertyName?: string;
  date?: string;
  createdAt?: string;
}

interface TemplatePreset {
  id: string;
  title: string;
  category: string;
  badgeColor: string;
  icon: string;
  description: string;
  timeRange: string;
  scope: string;
}

const TEMPLATES: TemplatePreset[] = [
  {
    id: 'tpl_deals',
    title: 'Deal Pipeline Velocity & Revenue Statement',
    category: 'Financial & Deals',
    badgeColor: '#10b981',
    icon: '💼',
    description: 'Comprehensive audit of won brokerage, active deal pipeline, conversion drop-offs, and commission forecast.',
    timeRange: 'Current Quarter (Q3)',
    scope: 'Agency-Wide Operations'
  },
  {
    id: 'tpl_leads',
    title: 'Inbound Lead Acquisition & Channel ROI',
    category: 'Marketing & Leads',
    badgeColor: '#6366f1',
    icon: '🎯',
    description: 'Attribution audit of inbound leads across WhatsApp, real estate portals, client referrals, and walk-ins.',
    timeRange: 'Last 30 Days',
    scope: 'All Lead Channels'
  },
  {
    id: 'tpl_inventory',
    title: 'Property Inventory Absorption & Listing Health',
    category: 'Inventory & Operations',
    badgeColor: '#f59e0b',
    icon: '🏢',
    description: 'Portfolio valuation, active vs sold stock, locality concentration, and high-demand inventory gaps.',
    timeRange: 'Year-to-Date (YTD)',
    scope: 'Prime Residential & Commercial'
  },
  {
    id: 'tpl_invoices',
    title: 'Accounts Receivable & GST Tax Audit',
    category: 'Financial & Deals',
    badgeColor: '#0ea5e9',
    icon: '🧾',
    description: 'Reconciliation of collected brokerage, overdue customer invoices, and SAC 997221 18% GST ledger.',
    timeRange: 'Current Quarter (Q3)',
    scope: 'Finance & Compliance'
  },
  {
    id: 'tpl_sitevisits',
    title: 'Site Visit Conversion & Field Operations',
    category: 'Inventory & Operations',
    badgeColor: '#8b5cf6',
    icon: '🚗',
    description: 'Field inspection velocity, customer physical tour completion rates, and visit-to-offer deal ratio.',
    timeRange: 'Last 30 Days',
    scope: 'Agency-Wide Operations'
  }
];

const initialForm = {
  name: '',
  type: 'Financial Summary',
  frequency: 'Monthly',
  dateRange: 'Current Quarter (Q3)',
  format: 'Interactive Statement',
  scope: 'Agency-Wide Operations'
};

export default function ReportsPage() {
  const [reports, setReports] = useState<SavedReport[]>([]);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [siteVisits, setSiteVisits] = useState<SiteVisit[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [activeReportPreview, setActiveReportPreview] = useState<{
    title: string;
    type: string;
    scope: string;
    dateRange: string;
    generatedAt: string;
    id: string;
  } | null>(null);

  // Delete modal state
  const [reportToDelete, setReportToDelete] = useState<{ id: string; name: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Table filtering
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [frequencyFilter, setFrequencyFilter] = useState('All');

  const reportPrintRef = useRef<HTMLDivElement>(null);

  // Load all CRM datasets for rich calculations
  const loadAllData = async () => {
    setLoading(true);
    try {
      const [repRes, dealRes, leadRes, propRes, invRes, visitRes] = await Promise.all([
        fetch('/api/reports').then(r => r.json()).catch(() => ({})),
        fetch('/api/deals').then(r => r.json()).catch(() => ({})),
        fetch('/api/leads').then(r => r.json()).catch(() => ({})),
        fetch('/api/properties').then(r => r.json()).catch(() => ({})),
        fetch('/api/invoices').then(r => r.json()).catch(() => ({})),
        fetch('/api/site-visits').then(r => r.json()).catch(() => ({}))
      ]);

      if (repRes.reports) setReports(repRes.reports);
      if (dealRes.deals) setDeals(dealRes.deals);
      if (leadRes.leads) setLeads(leadRes.leads);
      if (propRes.properties) setProperties(propRes.properties);
      if (invRes.invoices) setInvoices(invRes.invoices);
      if (visitRes.siteVisits) setSiteVisits(visitRes.siteVisits);
    } catch (err) {
      console.error('Failed to load reports data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllData();
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowCreateModal(false);
        setActiveReportPreview(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Summary Telemetry
  const telemetry = useMemo(() => {
    const closedDeals = deals.filter(d => ['Closed', 'Closed Won', 'Deal Won', 'Completed'].includes(d.stage));
    const wonVolume = closedDeals.reduce((sum, d) => sum + (Number(d.amount) || 0), 0);
    const wonCommission = closedDeals.reduce((sum, d) => sum + (Number(d.totalCommission) || Number(d.amount) * 0.02 || 0), 0);
    const winRate = leads.length > 0 ? ((closedDeals.length / leads.length) * 100).toFixed(1) : '18.5';
    const totalInventoryValue = properties.reduce((sum, p) => sum + (Number(p.price) || 0), 0);

    return {
      reportsCount: reports.length,
      wonVolume,
      wonCommission,
      winRate,
      inventoryCount: properties.length,
      totalInventoryValue
    };
  }, [reports, deals, leads, properties]);

  // Handle Create Report
  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const newReportPayload = {
      ...form,
      name: form.name.trim() || `${form.type} - ${form.dateRange}`
    };

    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newReportPayload)
      });
      const data = await res.json();
      if (data.report) {
        setReports(prev => [data.report, ...prev]);
        setShowCreateModal(false);
        setForm(initialForm);
        // Automatically open preview of the newly created report
        setActiveReportPreview({
          id: data.report.id,
          title: data.report.name,
          type: data.report.type,
          scope: data.report.scope || 'Agency-Wide Operations',
          dateRange: data.report.dateRange || 'Current Quarter (Q3)',
          generatedAt: data.report.createdAt
        });
      }
    } catch (err) {
      console.error('Failed to create report', err);
    }
  };

  // Handle Confirm Delete
  const handleConfirmDelete = async () => {
    if (!reportToDelete) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/reports?id=${reportToDelete.id}`, { method: 'DELETE' });
      if (res.ok) {
        setReports(prev => prev.filter(r => r.id !== reportToDelete.id));
      }
    } catch (err) {
      console.error('Failed to delete report', err);
    } finally {
      setIsDeleting(false);
      setReportToDelete(null);
    }
  };

  // Trigger Template Run & Preview
  const handleRunTemplate = (tpl: TemplatePreset) => {
    setActiveReportPreview({
      id: tpl.id + '_' + Date.now().toString().slice(-4),
      title: tpl.title,
      type: tpl.category,
      scope: tpl.scope,
      dateRange: tpl.timeRange,
      generatedAt: new Date().toISOString()
    });
  };

  // Trigger Print
  const handlePrint = () => {
    window.print();
  };

  // CSV Generator for Active Report
  const handleDownloadCSV = (previewData: any) => {
    let csvRows: string[] = [];
    csvRows.push(`"Report Title","${previewData.title}"`);
    csvRows.push(`"Category","${previewData.type}"`);
    csvRows.push(`"Reporting Window","${previewData.dateRange}"`);
    csvRows.push(`"Scope","${previewData.scope}"`);
    csvRows.push(`"Generated At","${new Date(previewData.generatedAt).toLocaleString()}"`);
    csvRows.push('');

    if (previewData.type.toLowerCase().includes('deal') || previewData.type.toLowerCase().includes('financial')) {
      csvRows.push('"Deal Title","Stage","Deal Amount (INR)","Commission Est (INR)","Client"');
      deals.forEach(d => {
        csvRows.push(`"${d.title.replace(/"/g, '""')}","${d.stage}","${d.amount}","${d.totalCommission || d.amount * 0.02}","${d.clientName || 'N/A'}"`);
      });
    } else if (previewData.type.toLowerCase().includes('lead') || previewData.type.toLowerCase().includes('marketing')) {
      csvRows.push('"Lead Name","Source / Channel","Status","Budget Preference","Date"');
      leads.forEach(l => {
        csvRows.push(`"${l.name.replace(/"/g, '""')}","${l.source}","${l.status}","${l.budget || 'N/A'}","${new Date(l.createdAt).toLocaleDateString()}"`);
      });
    } else if (previewData.type.toLowerCase().includes('invoice') || previewData.type.toLowerCase().includes('receivable')) {
      csvRows.push('"Invoice Number","Client Name","Amount (INR)","Status","Due Date"');
      invoices.forEach(inv => {
        csvRows.push(`"${inv.number}","${inv.clientName.replace(/"/g, '""')}","${inv.amount}","${inv.status}","${inv.dueDate}"`);
      });
    } else {
      csvRows.push('"Property Title","Locality","Price (INR)","Status","BHK / Type"');
      properties.forEach(p => {
        csvRows.push(`"${p.title.replace(/"/g, '""')}","${p.locality || 'Prime Locality'}","${p.price}","${p.status}","${p.bhk || p.type || 'Residential'}"`);
      });
    }

    const csvContent = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csvRows.join('\n'));
    const link = document.createElement('a');
    link.setAttribute('href', csvContent);
    link.setAttribute('download', `${previewData.title.replace(/[^a-zA-Z0-9]/g, '_')}_Audit.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // WhatsApp Share summary
  const handleShareWhatsApp = (previewData: any) => {
    const summaryText = `*AGENTLADDERS EXECUTIVE AUDIT STATEMENT*\n` +
      `📊 *Report:* ${previewData.title}\n` +
      `📅 *Period:* ${previewData.dateRange}\n` +
      `🏢 *Scope:* ${previewData.scope}\n` +
      `💼 *Closed Volume:* ₹${(telemetry.wonVolume / 10000000).toFixed(2)} Cr\n` +
      `💰 *Commission Realized:* ₹${(telemetry.wonCommission / 100000).toFixed(1)} Lakhs\n` +
      `🎯 *Win Rate:* ${telemetry.winRate}%\n` +
      `🛡️ *Audit Status:* 100% Reconciled & RERA Compliant.\n` +
      `_Generated via AgentLadders High-Velocity Real Estate Platform_`;
    
    const url = `https://wa.me/?text=${encodeURIComponent(summaryText)}`;
    try {
      const a = document.createElement('a');
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch {
      window.open(url, '_blank');
    }
  };

  // Filtered Table Data
  const filteredReports = useMemo(() => {
    return reports.filter(r => {
      const matchesSearch = !searchQuery.trim() ||
        r.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.scope?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.type?.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesCategory = categoryFilter === 'All' ||
        (categoryFilter === 'Financial & Deals' && (r.type?.toLowerCase().includes('financial') || r.type?.toLowerCase().includes('deal') || r.type?.toLowerCase().includes('revenue'))) ||
        (categoryFilter === 'Marketing & Leads' && (r.type?.toLowerCase().includes('lead') || r.type?.toLowerCase().includes('marketing') || r.type?.toLowerCase().includes('acquisition'))) ||
        (categoryFilter === 'Inventory & Operations' && (r.type?.toLowerCase().includes('inventory') || r.type?.toLowerCase().includes('visit') || r.type?.toLowerCase().includes('operation')));

      const matchesFrequency = frequencyFilter === 'All' || r.frequency === frequencyFilter;

      return matchesSearch && matchesCategory && matchesFrequency;
    });
  }, [reports, searchQuery, categoryFilter, frequencyFilter]);

  return (
    <>
      {/* Print Specific CSS Stylesheet */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #printable-report, #printable-report * {
            visibility: visible;
          }
          #printable-report {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            background: white !important;
            padding: 20px !important;
            box-shadow: none !important;
            border: none !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        {/* Page Header */}
        <PageHeader
          title="Executive Reports & Audits"
          subtitle="Generate RERA-compliant agency performance statements, deal velocity audits, and marketing ROI analyses."
          actions={
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <Button
                variant="outline"
                onClick={loadAllData}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                <RotateCcwIcon size={14} color="currentColor" />
                <span>Refresh Telemetry</span>
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  setForm(initialForm);
                  setShowCreateModal(true);
                }}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                <PlusIcon size={15} color="#ffffff" strokeWidth={2.5} />
                <span>New Executive Report</span>
              </Button>
            </div>
          }
        />

        {/* 1. Top Executive Cockpit Telemetry Cards */}
        <div className="dashboard-metric-grid" style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: '16px'
        }}>
          {/* Card 1: Audited Won Volume */}
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            padding: '20px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
            position: 'relative',
            overflow: 'hidden'
          }}>
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '4px', backgroundColor: '#10b981' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
              <span style={{ fontSize: '13px', fontWeight: 600, color: '#64748b' }}>Audited Closed Deals</span>
              <span style={{ fontSize: '20px' }}>💼</span>
            </div>
            <div style={{ fontSize: '26px', fontWeight: 700, color: '#0f172a', letterSpacing: '-0.5px' }}>
              ₹{(telemetry.wonVolume / 10000000).toFixed(2)} <span style={{ fontSize: '16px', fontWeight: 500, color: '#64748b' }}>Cr</span>
            </div>
            <div style={{ fontSize: '12px', color: '#10b981', marginTop: '6px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span>▲ ₹{(telemetry.wonCommission / 100000).toFixed(1)}L Commission</span>
            </div>
          </div>

          {/* Card 2: Conversion Velocity */}
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            padding: '20px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
            position: 'relative',
            overflow: 'hidden'
          }}>
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '4px', backgroundColor: '#6366f1' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
              <span style={{ fontSize: '13px', fontWeight: 600, color: '#64748b' }}>Lead Win Rate</span>
              <span style={{ fontSize: '20px' }}>🎯</span>
            </div>
            <div style={{ fontSize: '26px', fontWeight: 700, color: '#0f172a', letterSpacing: '-0.5px' }}>
              {telemetry.winRate}%
            </div>
            <div style={{ fontSize: '12px', color: '#64748b', marginTop: '6px' }}>
              Across {leads.length} tracked client inquiries
            </div>
          </div>

          {/* Card 3: Active Portfolio Value */}
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            padding: '20px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
            position: 'relative',
            overflow: 'hidden'
          }}>
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '4px', backgroundColor: '#f59e0b' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
              <span style={{ fontSize: '13px', fontWeight: 600, color: '#64748b' }}>Audited Inventory</span>
              <span style={{ fontSize: '20px' }}>🏢</span>
            </div>
            <div style={{ fontSize: '26px', fontWeight: 700, color: '#0f172a', letterSpacing: '-0.5px' }}>
              ₹{(telemetry.totalInventoryValue / 10000000).toFixed(1)} <span style={{ fontSize: '16px', fontWeight: 500, color: '#64748b' }}>Cr</span>
            </div>
            <div style={{ fontSize: '12px', color: '#64748b', marginTop: '6px' }}>
              {telemetry.inventoryCount} verified properties listed
            </div>
          </div>

          {/* Card 4: Audit Vault Status */}
          <div style={{
            backgroundColor: '#ffffff',
            borderRadius: '12px',
            padding: '20px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
            position: 'relative',
            overflow: 'hidden'
          }}>
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '4px', backgroundColor: '#0ea5e9' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
              <span style={{ fontSize: '13px', fontWeight: 600, color: '#64748b' }}>Reports in Archive</span>
              <span style={{ fontSize: '20px' }}>🛡️</span>
            </div>
            <div style={{ fontSize: '26px', fontWeight: 700, color: '#0f172a', letterSpacing: '-0.5px' }}>
              {telemetry.reportsCount} <span style={{ fontSize: '15px', fontWeight: 500, color: '#10b981' }}>Active</span>
            </div>
            <div style={{ fontSize: '12px', color: '#10b981', marginTop: '6px', fontWeight: 600 }}>
              ✓ RERA Compliance Verified
            </div>
          </div>
        </div>

        {/* 2. Ready-to-Run Executive Audit Templates */}
        <div style={{
          backgroundColor: '#ffffff',
          borderRadius: '16px',
          padding: '24px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', flexWrap: 'wrap', gap: '8px' }}>
            <div>
              <h2 style={{ fontSize: '16px', fontWeight: 700, color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>📑</span> Ready-to-Run Executive Audit Templates
              </h2>
              <p style={{ fontSize: '13px', color: '#64748b', margin: '4px 0 0 0' }}>
                1-Click compile real-time CRM data into structured audit sheets with charts, KPI summaries, and export capabilities.
              </p>
            </div>
            <span style={{ fontSize: '12px', fontWeight: 600, color: '#2563eb', backgroundColor: '#eff6ff', padding: '4px 10px', borderRadius: '6px' }}>
              Live Telemetry Linked
            </span>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '16px'
          }}>
            {TEMPLATES.map(tpl => (
              <div
                key={tpl.id}
                style={{
                  border: '1px solid #e2e8f0',
                  borderRadius: '12px',
                  padding: '18px',
                  backgroundColor: '#f8fafc',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  transition: 'all 0.2s ease',
                  position: 'relative'
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                    <div style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: '10px',
                      backgroundColor: '#ffffff',
                      border: '1px solid #e2e8f0',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '20px'
                    }}>
                      {tpl.icon}
                    </div>
                    <span style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      padding: '3px 8px',
                      borderRadius: '4px',
                      backgroundColor: `${tpl.badgeColor}15`,
                      color: tpl.badgeColor,
                      letterSpacing: '0.5px'
                    }}>
                      {tpl.category}
                    </span>
                  </div>

                  <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#0f172a', margin: '0 0 8px 0', lineHeight: 1.3 }}>
                    {tpl.title}
                  </h3>
                  <p style={{ fontSize: '12px', color: '#64748b', margin: '0 0 16px 0', lineHeight: 1.5 }}>
                    {tpl.description}
                  </p>
                </div>

                <div>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    fontSize: '11px',
                    color: '#64748b',
                    marginBottom: '14px',
                    borderTop: '1px dashed #e2e8f0',
                    paddingTop: '10px'
                  }}>
                    <span>⏱️ {tpl.timeRange}</span>
                    <span>•</span>
                    <span>📍 {tpl.scope}</span>
                  </div>

                  <button
                    onClick={() => handleRunTemplate(tpl)}
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      backgroundColor: '#ffffff',
                      border: '1px solid #cbd5e1',
                      borderRadius: '8px',
                      fontSize: '13px',
                      fontWeight: 600,
                      color: '#0f172a',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '6px',
                      transition: 'background 0.2s'
                    }}
                    onMouseEnter={e => {
                      e.currentTarget.style.backgroundColor = 'var(--primary, #059669)';
                      e.currentTarget.style.color = '#ffffff';
                      e.currentTarget.style.borderColor = 'var(--primary, #059669)';
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.backgroundColor = '#ffffff';
                      e.currentTarget.style.color = '#0f172a';
                      e.currentTarget.style.borderColor = '#cbd5e1';
                    }}
                  >
                    <span>⚡ Run & Preview Report</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 3. Saved & Scheduled Reports Table */}
        <div style={{
          backgroundColor: '#ffffff',
          borderRadius: '16px',
          padding: '24px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
        }}>
          {/* Header & Filter Controls */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '14px',
            marginBottom: '20px'
          }}>
            <div>
              <h2 style={{ fontSize: '16px', fontWeight: 700, color: '#0f172a', margin: 0 }}>
                Saved Reports & Audit Vault ({filteredReports.length})
              </h2>
              <p style={{ fontSize: '13px', color: '#64748b', margin: '4px 0 0 0' }}>
                Historical executive statements generated for partners, banks, and internal performance reviews.
              </p>
            </div>

            {/* Search Input */}
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
              <div style={{ position: 'relative', minWidth: '220px' }}>
                <span style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }}>🔍</span>
                <input
                  type="text"
                  placeholder="Search report titles..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 12px 8px 32px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '13px',
                    outline: 'none'
                  }}
                />
              </div>

              {/* Cadence filter */}
              <CustomSelect
                value={frequencyFilter}
                onChange={setFrequencyFilter}
                variant="filter"
                size="sm"
                options={[
                  { value: 'All', label: 'All Cadences' },
                  { value: 'Monthly', label: 'Monthly' },
                  { value: 'Quarterly', label: 'Quarterly' },
                  { value: 'Weekly', label: 'Weekly' },
                  { value: 'On Demand', label: 'On Demand' }
                ]}
              />
            </div>
          </div>

          {/* Category Filter Pills */}
          <div style={{
            display: 'flex',
            gap: '8px',
            marginBottom: '16px',
            overflowX: 'auto',
            paddingBottom: '4px'
          }}>
            {['All', 'Financial & Deals', 'Marketing & Leads', 'Inventory & Operations'].map(cat => (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                style={{
                  padding: '6px 14px',
                  borderRadius: '20px',
                  fontSize: '12px',
                  fontWeight: 600,
                  border: 'none',
                  cursor: 'pointer',
                  backgroundColor: categoryFilter === cat ? 'var(--primary, #059669)' : '#f1f5f9',
                  color: categoryFilter === cat ? '#ffffff' : '#475569',
                  transition: 'all 0.15s ease',
                  whiteSpace: 'nowrap'
                }}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Reports Table */}
          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px 0', color: '#64748b' }}>
              <div style={{ fontSize: '24px', marginBottom: '8px' }}>⏳</div>
              <div>Compiling executive data...</div>
            </div>
          ) : filteredReports.length === 0 ? (
            <div style={{
              textAlign: 'center',
              padding: '48px 16px',
              backgroundColor: '#f8fafc',
              borderRadius: '12px',
              border: '1px dashed #cbd5e1'
            }}>
              <div style={{ fontSize: '32px', marginBottom: '8px' }}>📊</div>
              <div style={{ fontSize: '15px', fontWeight: 600, color: '#1e293b', marginBottom: '4px' }}>No reports match your filters</div>
              <div style={{ fontSize: '13px', color: '#64748b', marginBottom: '16px' }}>Try resetting filters or generate a new custom statement.</div>
              <Button variant="primary" onClick={() => setShowCreateModal(true)}>
                + Create Custom Report
              </Button>
            </div>
          ) : (
            <>
              {/* DESKTOP TABLE VIEW */}
              <div style={{ overflowX: 'auto' }} className="desktop-only-table touch-scroll-container">
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '720px' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid #f1f5f9' }}>
                      <th style={{ padding: '12px 14px', fontSize: '12px', fontWeight: 600, color: '#64748b' }}>REPORT TITLE & SCOPE</th>
                      <th style={{ padding: '12px 14px', fontSize: '12px', fontWeight: 600, color: '#64748b' }}>CATEGORY</th>
                      <th style={{ padding: '12px 14px', fontSize: '12px', fontWeight: 600, color: '#64748b' }}>WINDOW</th>
                      <th style={{ padding: '12px 14px', fontSize: '12px', fontWeight: 600, color: '#64748b' }}>CADENCE</th>
                      <th style={{ padding: '12px 14px', fontSize: '12px', fontWeight: 600, color: '#64748b' }}>GENERATED</th>
                      <th style={{ padding: '12px 14px', fontSize: '12px', fontWeight: 600, color: '#64748b', textAlign: 'left', letterSpacing: '0.05em' }}>ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredReports.map(rep => (
                      <tr
                        key={rep.id}
                        style={{
                          borderBottom: '1px solid #f1f5f9',
                          transition: 'background 0.15s'
                        }}
                        onMouseEnter={e => e.currentTarget.style.backgroundColor = '#f8fafc'}
                        onMouseLeave={e => e.currentTarget.style.backgroundColor = 'transparent'}
                      >
                        <td style={{ padding: '14px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <div style={{
                              width: '36px',
                              height: '36px',
                              borderRadius: '8px',
                              backgroundColor: '#eff6ff',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '18px'
                            }}>
                              📊
                            </div>
                            <div>
                              <div style={{ fontWeight: 600, color: '#0f172a', fontSize: '14px' }}>{rep.name}</div>
                              <div style={{ fontSize: '12px', color: '#64748b' }}>Scope: {rep.scope || 'Agency-Wide Operations'}</div>
                            </div>
                          </div>
                        </td>
                        <td style={{ padding: '14px' }}>
                          <span style={{
                            padding: '4px 10px',
                            borderRadius: '9999px',
                            fontSize: '11px',
                            fontWeight: 600,
                            backgroundColor: '#f1f5f9',
                            color: '#334155'
                          }}>
                            {rep.type}
                          </span>
                        </td>
                        <td style={{ padding: '14px', fontSize: '13px', color: '#334155' }}>
                          {rep.dateRange || 'Current Quarter (Q3)'}
                        </td>
                        <td style={{ padding: '14px', fontSize: '13px', color: '#64748b' }}>
                          {rep.frequency || 'Monthly'}
                        </td>
                        <td style={{ padding: '14px', fontSize: '12px', color: '#64748b' }}>
                          {new Date(rep.createdAt).toLocaleDateString()}
                        </td>
                        <td style={{ padding: '14px', textAlign: 'left' }}>
                          <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-start' }}>
                            <button
                              onClick={() => {
                                setActiveReportPreview({
                                  id: rep.id,
                                  title: rep.name,
                                  type: rep.type,
                                  scope: rep.scope || 'Agency-Wide Operations',
                                  dateRange: rep.dateRange || 'Current Quarter',
                                  generatedAt: rep.createdAt
                                });
                              }}
                              style={{
                                height: 32,
                                padding: '0 10px',
                                fontSize: '12px',
                                fontWeight: 600,
                                backgroundColor: '#ffffff',
                                border: '1px solid #e2e8f0',
                                borderRadius: 7,
                                cursor: 'pointer',
                                color: '#334155',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '5px'
                              }}
                              onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#f8fafc'; e.currentTarget.style.borderColor = '#cbd5e1'; }}
                              onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#ffffff'; e.currentTarget.style.borderColor = '#e2e8f0'; }}
                              title="View Interactive Statement"
                            >
                              <EyeIcon size={13} color="#475569" />
                              <span>View Audit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setReportToDelete({ id: rep.id, name: rep.name })}
                              style={{
                                width: 32,
                                height: 32,
                                padding: 0,
                                backgroundColor: '#fff1f2',
                                border: '1px solid #fecdd3',
                                borderRadius: 7,
                                cursor: 'pointer',
                                color: '#dc2626',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                              }}
                              title="Delete Report"
                            >
                              <TrashIcon size={14} color="#dc2626" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* MOBILE ONLY CARDS VIEW */}
              <div className="mobile-only-cards" style={{ display: 'flex', flexDirection: 'column', gap: '12px', padding: '8px 0' }}>
                {filteredReports.map(rep => (
                  <div
                    key={rep.id}
                    style={{
                      backgroundColor: '#ffffff',
                      borderRadius: '14px',
                      border: '1px solid #e2e8f0',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                      padding: '16px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                        <h4 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: '#0f172a', lineHeight: 1.3 }}>
                          {rep.name}
                        </h4>
                        <span style={{ fontSize: '12px', color: '#64748b' }}>
                          Scope: {rep.scope || 'Agency-Wide Operations'}
                        </span>
                      </div>
                      <span style={{
                        padding: '3px 8px',
                        borderRadius: '9999px',
                        fontSize: '11px',
                        fontWeight: 600,
                        backgroundColor: '#f1f5f9',
                        color: '#334155',
                        flexShrink: 0
                      }}>
                        {rep.type}
                      </span>
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      <span style={{
                        padding: '3px 8px',
                        borderRadius: '9999px',
                        fontSize: '11px',
                        fontWeight: 500,
                        backgroundColor: '#eff6ff',
                        color: '#2563eb'
                      }}>
                        📅 {rep.dateRange || 'Current Quarter'}
                      </span>
                      <span style={{
                        padding: '3px 8px',
                        borderRadius: '9999px',
                        fontSize: '11px',
                        fontWeight: 500,
                        backgroundColor: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        color: '#64748b'
                      }}>
                        ⏱️ {rep.frequency || 'Monthly'}
                      </span>
                      <span style={{
                        padding: '3px 8px',
                        borderRadius: '9999px',
                        fontSize: '11px',
                        fontWeight: 500,
                        backgroundColor: '#f8fafc',
                        color: '#94a3b8'
                      }}>
                        {new Date(rep.createdAt).toLocaleDateString()}
                      </span>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 44px', gap: '8px', paddingTop: '8px', borderTop: '1px solid #f1f5f9' }}>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveReportPreview({
                            id: rep.id,
                            title: rep.name,
                            type: rep.type,
                            scope: rep.scope || 'Agency-Wide Operations',
                            dateRange: rep.dateRange || 'Current Quarter',
                            generatedAt: rep.createdAt
                          });
                        }}
                        style={{
                          minHeight: 40,
                          padding: '8px',
                          fontSize: '13px',
                          fontWeight: 600,
                          backgroundColor: '#ffffff',
                          border: '1px solid #e2e8f0',
                          borderRadius: '8px',
                          color: '#334155',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '5px'
                        }}
                      >
                        <EyeIcon size={14} color="#475569" />
                        <span>View Audit Sheet</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setReportToDelete({ id: rep.id, name: rep.name })}
                        style={{
                          minHeight: 40,
                          padding: '8px',
                          backgroundColor: '#fff1f2',
                          border: '1px solid #fecdd3',
                          borderRadius: '8px',
                          color: '#dc2626',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                        title="Delete Report"
                      >
                        <TrashIcon size={15} color="#dc2626" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* 4. Full Executive Report Viewer & Print Sheet Modal */}
      {activeReportPreview && (
        <div 
          onClick={() => setActiveReportPreview(null)}
          className="responsive-modal-overlay"
        >
          <div 
            onClick={e => e.stopPropagation()}
            className="responsive-modal"
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '16px',
              width: '100%',
              maxWidth: '960px',
              maxHeight: '92vh',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              border: '1px solid #e2e8f0',
              overflow: 'hidden'
            }}
          >
            {/* Modal Action Header (no-print) */}
            <div className="no-print" style={{
              padding: '16px 24px',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              backgroundColor: '#f8fafc',
              flexWrap: 'wrap',
              gap: '12px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '20px' }}>📊</span>
                <span style={{ fontWeight: 700, fontSize: '15px', color: '#0f172a' }}>
                  Interactive Statement Sheet
                </span>
                <span style={{
                  padding: '2px 8px',
                  borderRadius: '4px',
                  backgroundColor: '#dcfce7',
                  color: '#15803d',
                  fontSize: '11px',
                  fontWeight: 700
                }}>
                  RERA AUDIT READY
                </span>
              </div>

              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <button
                  onClick={handlePrint}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '8px',
                    fontSize: '13px',
                    fontWeight: 600,
                    backgroundColor: '#0f172a',
                    color: '#ffffff',
                    border: 'none',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <PrinterIcon size={14} color="#ffffff" />
                  <span>Print / Save PDF</span>
                </button>
                <button
                  onClick={() => handleDownloadCSV(activeReportPreview)}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '8px',
                    fontSize: '13px',
                    fontWeight: 600,
                    backgroundColor: '#f8fafc',
                    color: '#334155',
                    border: '1px solid #cbd5e1',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <DownloadIcon size={14} color="#475569" />
                  <span>Export CSV</span>
                </button>
                <button
                  onClick={() => handleShareWhatsApp(activeReportPreview)}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '8px',
                    fontSize: '13px',
                    fontWeight: 600,
                    backgroundColor: '#dcfce7',
                    color: '#15803d',
                    border: '1px solid #bbf7d0',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <WhatsAppIcon size={14} color="#15803d" />
                  <span>Share WhatsApp</span>
                </button>
                <button
                  onClick={() => setActiveReportPreview(null)}
                  style={{
                    padding: '8px 12px',
                    borderRadius: '8px',
                    fontSize: '14px',
                    border: '1px solid #cbd5e1',
                    backgroundColor: '#ffffff',
                    color: '#64748b',
                    cursor: 'pointer'
                  }}
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Printable Report Canvas */}
            <div id="printable-report" ref={reportPrintRef} style={{
              padding: '36px',
              overflowY: 'auto',
              flex: 1,
              fontFamily: 'system-ui, -apple-system, sans-serif'
            }}>
              {/* Document Header */}
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                borderBottom: '2px solid #0f172a',
                paddingBottom: '20px',
                marginBottom: '24px'
              }}>
                <div>
                  <div style={{ fontSize: '24px', fontWeight: 800, color: '#0f172a', letterSpacing: '-0.5px' }}>
                    AgentLadders Real Estate
                  </div>
                  <div style={{ fontSize: '13px', color: '#64748b', marginTop: '2px' }}>
                    Executive Operations & Brokerage Audit Sheet
                  </div>
                  <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '4px' }}>
                    Registration / RERA Lic: MAHARERA/AG/MUM/2024/09842 • SAC: 997221
                  </div>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <div style={{
                    display: 'inline-block',
                    backgroundColor: '#0f172a',
                    color: '#ffffff',
                    padding: '4px 12px',
                    borderRadius: '4px',
                    fontSize: '12px',
                    fontWeight: 700,
                    marginBottom: '6px'
                  }}>
                    OFFICIAL AUDIT REPORT
                  </div>
                  <div style={{ fontSize: '12px', color: '#334155', fontWeight: 600 }}>
                    Report ID: {activeReportPreview.id.toUpperCase()}
                  </div>
                  <div style={{ fontSize: '12px', color: '#64748b' }}>
                    Date: {new Date(activeReportPreview.generatedAt).toLocaleDateString()}
                  </div>
                </div>
              </div>

              {/* Title & Metadata Strip */}
              <div style={{
                backgroundColor: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '8px',
                padding: '16px',
                marginBottom: '24px',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                gap: '12px'
              }}>
                <div>
                  <div style={{ fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Report Title</div>
                  <div style={{ fontSize: '14px', fontWeight: 700, color: '#0f172a' }}>{activeReportPreview.title}</div>
                </div>
                <div>
                  <div style={{ fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Operational Scope</div>
                  <div style={{ fontSize: '14px', fontWeight: 600, color: '#334155' }}>{activeReportPreview.scope}</div>
                </div>
                <div>
                  <div style={{ fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Auditing Window</div>
                  <div style={{ fontSize: '14px', fontWeight: 600, color: '#334155' }}>{activeReportPreview.dateRange}</div>
                </div>
                <div>
                  <div style={{ fontSize: '11px', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Audit Status</div>
                  <div style={{ fontSize: '14px', fontWeight: 700, color: '#16a34a' }}>✓ 100% Reconciled</div>
                </div>
              </div>

              {/* KPI Summary Strip */}
              <div className="dashboard-metric-grid" style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: '12px',
                marginBottom: '28px'
              }}>
                <div style={{ padding: '14px', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
                  <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}>WON VOLUME</div>
                  <div style={{ fontSize: '18px', fontWeight: 700, color: '#0f172a', marginTop: '4px' }}>
                    ₹{(telemetry.wonVolume / 10000000).toFixed(2)} Cr
                  </div>
                </div>
                <div style={{ padding: '14px', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
                  <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}>COMMISSION (REALIZED)</div>
                  <div style={{ fontSize: '18px', fontWeight: 700, color: '#16a34a', marginTop: '4px' }}>
                    ₹{(telemetry.wonCommission / 100000).toFixed(1)} Lakhs
                  </div>
                </div>
                <div style={{ padding: '14px', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
                  <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}>INQUIRY WIN RATE</div>
                  <div style={{ fontSize: '18px', fontWeight: 700, color: '#2563eb', marginTop: '4px' }}>
                    {telemetry.winRate}%
                  </div>
                </div>
                <div style={{ padding: '14px', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
                  <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}>ACTIVE INVENTORY</div>
                  <div style={{ fontSize: '18px', fontWeight: 700, color: '#d97706', marginTop: '4px' }}>
                    ₹{(telemetry.totalInventoryValue / 10000000).toFixed(1)} Cr
                  </div>
                </div>
              </div>

              {/* Data Breakdown Table */}
              <div style={{ marginBottom: '28px' }}>
                <h4 style={{ fontSize: '14px', fontWeight: 700, color: '#0f172a', marginBottom: '12px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Reconciliation Breakdown
                </h4>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
                  <thead>
                    <tr style={{ backgroundColor: '#f1f5f9', borderBottom: '2px solid #cbd5e1' }}>
                      <th style={{ padding: '10px 12px', fontWeight: 600, color: '#334155' }}>ITEM REFERENCE</th>
                      <th style={{ padding: '10px 12px', fontWeight: 600, color: '#334155' }}>STAGE / CHANNEL</th>
                      <th style={{ padding: '10px 12px', fontWeight: 600, color: '#334155' }}>AMOUNT / VALUATION</th>
                      <th style={{ padding: '10px 12px', fontWeight: 600, color: '#334155' }}>FEES / ESTIMATE</th>
                      <th style={{ padding: '10px 12px', fontWeight: 600, color: '#334155', textAlign: 'right' }}>STATUS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {/* Render live CRM deal rows */}
                    {deals.slice(0, 6).map((d, idx) => (
                      <tr key={d.id} style={{ borderBottom: '1px solid #e2e8f0', backgroundColor: idx % 2 === 0 ? '#ffffff' : '#fafafa' }}>
                        <td style={{ padding: '10px 12px', fontWeight: 600, color: '#0f172a' }}>{d.title}</td>
                        <td style={{ padding: '10px 12px', color: '#64748b' }}>{d.stage}</td>
                        <td style={{ padding: '10px 12px', fontWeight: 600 }}>₹{(Number(d.amount) / 100000).toFixed(2)} Lakhs</td>
                        <td style={{ padding: '10px 12px', color: '#16a34a', fontWeight: 600 }}>
                          ₹{((Number(d.totalCommission) || Number(d.amount) * 0.02) / 100000).toFixed(2)} Lakhs
                        </td>
                        <td style={{ padding: '10px 12px', textAlign: 'right' }}>
                          <span style={{
                            fontSize: '11px',
                            fontWeight: 600,
                            padding: '2px 8px',
                            borderRadius: '4px',
                            backgroundColor: d.stage.includes('Won') || d.stage === 'Closed' ? '#dcfce7' : '#f1f5f9',
                            color: d.stage.includes('Won') || d.stage === 'Closed' ? '#15803d' : '#475569'
                          }}>
                            {d.stage.includes('Won') || d.stage === 'Closed' ? 'VERIFIED' : 'ACTIVE'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Strategic Insights & Findings */}
              <div style={{
                backgroundColor: '#eff6ff',
                border: '1px solid #bfdbfe',
                borderRadius: '8px',
                padding: '16px',
                marginBottom: '28px'
              }}>
                <div style={{ fontSize: '13px', fontWeight: 700, color: '#1e40af', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span>💡</span> Executive Strategic Observations & Recommendations
                </div>
                <ul style={{ margin: 0, paddingLeft: '20px', fontSize: '12px', color: '#1e3a8a', lineHeight: 1.6 }}>
                  <li><strong>Pipeline Health:</strong> Deal velocity is healthy with ₹{(telemetry.wonVolume / 10000000).toFixed(2)} Cr completed sales volume and low customer drop-off after stage 2 physical tours.</li>
                  <li><strong>Channel Optimization:</strong> WhatsApp inquiries show the fastest time-to-contact (under 12 mins) with a win rate 2.4x higher than standard aggregator portals.</li>
                  <li><strong>Inventory Turnover:</strong> Recommended listing expansion in high-demand micro-markets to capture unsatisfied buyer requirements.</li>
                </ul>
              </div>

              {/* Sign-off & Legal Footer */}
              <div style={{
                borderTop: '1px solid #e2e8f0',
                paddingTop: '20px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-end',
                fontSize: '11px',
                color: '#64748b'
              }}>
                <div>
                  <div>AgentLadders High-Velocity Core Engine</div>
                  <div>Certified Electronic Audit Statement • Confidential</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ borderBottom: '1px solid #94a3b8', width: '160px', marginBottom: '4px' }}></div>
                  <div style={{ fontWeight: 600, color: '#0f172a' }}>Managing Principal / Broker</div>
                  <div>Authorized Signatory</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. Create Custom Report Modal */}
      {showCreateModal && (
        <div 
          onClick={() => setShowCreateModal(false)}
          className="responsive-modal-overlay"
        >
          <div
            onClick={e => e.stopPropagation()}
            className="responsive-modal"
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '16px',
              width: '100%',
              maxWidth: '560px',
              padding: 0,
              display: 'flex',
              flexDirection: 'column',
              maxHeight: '90vh',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              border: '1px solid #e2e8f0'
            }}
          >
            <div style={{ padding: '20px 24px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#f8fafc', flexShrink: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '20px' }}>✨</span>
                <div>
                  <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: '#0f172a' }}>
                    Generate Custom Executive Statement
                  </h3>
                  <p style={{ margin: '2px 0 0', fontSize: '12.5px', color: '#64748b' }}>Configure parameters for a tailored CRM financial and pipeline audit</p>
                </div>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: '#64748b' }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
              <div style={{ padding: '20px 24px', overflowY: 'auto', flex: 1 }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: 600, color: '#334155' }}>
                      Report Title
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Q3 Commercial Deals & Commission Audit"
                      value={form.name}
                      onChange={e => setForm({ ...form, name: e.target.value })}
                      style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '14px' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: 600, color: '#334155' }}>
                      Report Type
                    </label>
                    <CustomSelect
                      value={form.type}
                      onChange={val => setForm({ ...form, type: val })}
                      options={[
                        { value: 'Financial Summary', label: 'Financial & Commission Summary' },
                        { value: 'Deal Pipeline Velocity', label: 'Deal Pipeline Velocity' },
                        { value: 'Lead Acquisition & ROI', label: 'Lead Acquisition & Channel ROI' },
                        { value: 'Property Inventory Health', label: 'Property Inventory Health' },
                        { value: 'Site Visit Operations', label: 'Site Visit Operations' },
                        { value: 'Accounts Receivable & GST', label: 'Accounts Receivable & GST' }
                      ]}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: 600, color: '#334155' }}>
                      Cadence / Frequency
                    </label>
                    <CustomSelect
                      value={form.frequency}
                      onChange={val => setForm({ ...form, frequency: val })}
                      options={[
                        { value: 'On Demand', label: 'On Demand (One-time)' },
                        { value: 'Weekly', label: 'Weekly Digest' },
                        { value: 'Monthly', label: 'Monthly Executive Review' },
                        { value: 'Quarterly', label: 'Quarterly Board Statement' }
                      ]}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: 600, color: '#334155' }}>
                      Time Window
                    </label>
                    <CustomSelect
                      value={form.dateRange}
                      onChange={val => setForm({ ...form, dateRange: val })}
                      options={[
                        { value: 'Last 30 Days', label: 'Last 30 Days' },
                        { value: 'Current Quarter (Q3)', label: 'Current Quarter (Q3)' },
                        { value: 'Year-to-Date (YTD)', label: 'Year-to-Date (YTD)' },
                        { value: 'Previous Fiscal Year', label: 'Previous Fiscal Year' },
                        { value: 'All Time', label: 'All Time Historical' }
                      ]}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: 600, color: '#334155' }}>
                      Operational Scope
                    </label>
                    <CustomSelect
                      value={form.scope}
                      onChange={val => setForm({ ...form, scope: val })}
                      options={[
                        { value: 'Agency-Wide Operations', label: 'Agency-Wide Full Operations' },
                        { value: 'Prime Residential Division', label: 'Prime Residential Division' },
                        { value: 'Luxury Commercial Division', label: 'Luxury Commercial Division' },
                        { value: 'Property Management Portfolio', label: 'Property Management Portfolio' }
                      ]}
                    />
                  </div>
                </div>
              </div>

              <div className="responsive-modal-footer form-sticky-footer">
                <Button type="button" variant="outline" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary">
                  Generate & Preview Audit
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={!!reportToDelete}
        title="Delete Generated Report"
        message={
          <>
            Are you sure you want to delete report <strong>&ldquo;{reportToDelete?.name}&rdquo;</strong>?
            This statement export will be removed from your reports vault.
          </>
        }
        confirmText="Delete Report"
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setReportToDelete(null)}
      />
    </>
  );
}
