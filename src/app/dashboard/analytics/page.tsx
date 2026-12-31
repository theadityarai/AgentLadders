'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/Button';
import { DownloadIcon } from '@/components/icons/NavIcons';
import { formatINR } from '@/lib/formatters';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';

export default function AnalyticsPage() {
  const [data, setData] = useState<any>(null);
  const [deals, setDeals] = useState<any[]>([]);
  const [leads, setLeads] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [timeRange, setTimeRange] = useState<'30d' | '90d' | 'ytd' | 'all'>('ytd');

  useEffect(() => {
    const loadData = async () => {
      try {
        const [statsRes, dealsRes, leadsRes] = await Promise.all([
          fetch('/api/dashboard-stats'),
          fetch('/api/deals'),
          fetch('/api/leads'),
        ]);
        const statsJson = await statsRes.json().catch(() => ({}));
        const dealsJson = await dealsRes.json().catch(() => ({}));
        const leadsJson = await leadsRes.json().catch(() => ({}));
        setData(statsJson);
        setDeals(Array.isArray(dealsJson.deals) ? dealsJson.deals : []);
        setLeads(Array.isArray(leadsJson.leads) ? leadsJson.leads : []);
      } catch {
        setError('Unable to load analytics right now. Please refresh and try again.');
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const chartData = useMemo(() => {
    if (!data?.chartData) return [];
    if (timeRange === '30d') return data.chartData.slice(-2);
    if (timeRange === '90d') return data.chartData.slice(-3);
    if (timeRange === 'ytd') return data.chartData.slice(-5);
    return data.chartData;
  }, [data, timeRange]);

  const reactiveMetrics = useMemo(() => {
    const wonDeals = deals.filter(d => (d.stage || '').toLowerCase().includes('won') || (d.stage || '').toLowerCase().includes('registr'));
    const totalDealsValue = deals.reduce((acc, d) => acc + (Number(d.amount ?? d.dealValue) || 0), 0);
    const closedValue = wonDeals.reduce((acc, d) => acc + (Number(d.amount ?? d.dealValue) || 0), 0);
    const displayRevenue = closedValue > 0 ? closedValue : totalDealsValue;
    const totalLeadsCount = leads.length;
    const conversionRate = totalLeadsCount > 0 ? ((deals.length / totalLeadsCount) * 100).toFixed(1) + '%' : '0.0%';

    return {
      revenue: formatINR(displayRevenue),
      leads: totalLeadsCount,
      deals: deals.length,
      wonCount: wonDeals.length,
      conversionRate,
    };
  }, [deals, leads]);

  const brokerLeaderboard = useMemo(() => {
    const map = new Map<string, { name: string; deals: number; wonDeals: number; volume: number; commission: number }>();
    deals.forEach(d => {
      const name = (d.assignedBroker || 'Unassigned Advisor').trim();
      const entry = map.get(name) || { name, deals: 0, wonDeals: 0, volume: 0, commission: 0 };
      const val = Number(d.amount ?? d.dealValue) || 0;
      const comm = Number(d.commissionAmount) || val * 0.02;
      entry.deals += 1;
      if ((d.stage || '').toLowerCase().includes('won') || (d.stage || '').toLowerCase().includes('registr')) {
        entry.wonDeals += 1;
      }
      entry.volume += val;
      entry.commission += comm;
      map.set(name, entry);
    });
    return Array.from(map.values()).sort((a, b) => b.volume - a.volume);
  }, [deals]);

  const handleExport = () => {
    if (!data) return;
    const rows = [
      ['Metric', 'Value', 'Time Range'],
      ['Pipeline Value', reactiveMetrics.revenue, timeRange.toUpperCase()],
      ['Total Inquiries', reactiveMetrics.leads, timeRange.toUpperCase()],
      ['Active / Tracked Deals', reactiveMetrics.deals, timeRange.toUpperCase()],
      ['Inquiry-to-Deal Ratio', reactiveMetrics.conversionRate, timeRange.toUpperCase()],
      [],
      ['Month', 'Revenue (INR)', 'Inbound Leads'],
    ];
    chartData.forEach((row: any) => {
      rows.push([row.name, row.revenue, row.leads]);
    });
    const csvContent = 'data:text/csv;charset=utf-8,' + rows.map(e => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `agentladders_analytics_${timeRange}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <>
      <PageHeader
        title="Performance Analytics"
        subtitle="Live tracking of your agency's buyer inquiries, active pipeline value, and advisor deal conversion"
        actions={
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
            <div className="segmented-view-control">
              {(['30d', '90d', 'ytd', 'all'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setTimeRange(r)}
                  style={{
                    padding: '6px 12px',
                    fontSize: '12px',
                    fontWeight: timeRange === r ? 700 : 500,
                    borderRadius: '7px',
                    border: 'none',
                    backgroundColor: timeRange === r ? 'var(--primary, #059669)' : 'transparent',
                    color: timeRange === r ? '#ffffff' : '#64748b',
                    boxShadow: timeRange === r ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {r === '30d' ? '30 Days' : r === '90d' ? '90 Days' : r === 'ytd' ? 'YTD' : 'All Time'}
                </button>
              ))}
            </div>
            <Button variant="outline" onClick={handleExport} style={{ gap: '6px' }}>
              <DownloadIcon size={14} color="currentColor" />
              <span>Export CSV</span>
            </Button>
          </div>
        }
      />

      {loading ? (
        <p style={{ padding: 24, color: '#64748b' }}>Loading live workspace metrics...</p>
      ) : error ? (
        <div style={{ padding: 24, color: '#b91c1c', backgroundColor: '#fef2f2', borderRadius: 12, border: '1px solid #fecaca' }}>
          {error}
        </div>
      ) : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '24px' }}>
            <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '12px', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-sm)' }}>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '0 0 8px', fontWeight: 600 }}>
                Total Deal Value
              </p>
              <h3 style={{ fontSize: '26px', fontWeight: 800, color: 'var(--primary-color)', margin: '0 0 6px' }}>{reactiveMetrics.revenue}</h3>
              <span style={{ fontSize: '11.5px', color: '#475569', fontWeight: 600 }}>Across {reactiveMetrics.deals} tracked mandates</span>
            </div>

            <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '12px', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-sm)' }}>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '0 0 8px', fontWeight: 600 }}>Saved Buyer Inquiries</p>
              <h3 style={{ fontSize: '26px', fontWeight: 800, color: '#0f172a', margin: '0 0 6px' }}>{reactiveMetrics.leads}</h3>
              <span style={{ fontSize: '11.5px', color: 'var(--primary, #059669)', fontWeight: 600 }}>Active workspace buyers</span>
            </div>

            <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '12px', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-sm)' }}>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '0 0 8px', fontWeight: 600 }}>Deals in Pipeline</p>
              <h3 style={{ fontSize: '26px', fontWeight: 800, color: '#0f172a', margin: '0 0 6px' }}>{reactiveMetrics.deals}</h3>
              <span style={{ fontSize: '11.5px', color: '#059669', fontWeight: 600 }}>{reactiveMetrics.wonCount} closed / registered</span>
            </div>

            <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '12px', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-sm)' }}>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '0 0 8px', fontWeight: 600 }}>Inquiry-to-Deal Ratio</p>
              <h3 style={{ fontSize: '26px', fontWeight: 800, color: '#0f172a', margin: '0 0 6px' }}>{reactiveMetrics.conversionRate}</h3>
              <span style={{ fontSize: '11.5px', color: '#64748b', fontWeight: 600 }}>Live workspace calculation</span>
            </div>
          </div>

          <div className="analytics-grid-2" style={{ marginBottom: '24px' }}>
            <div style={{ backgroundColor: 'white', padding: '24px', borderRadius: '12px', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-sm)' }}>
              <div style={{ marginBottom: '20px' }}>
                <h3 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                  Monthly Value Trend ({timeRange.toUpperCase()})
                </h3>
                <p style={{ fontSize: '12px', color: '#64748b', margin: '4px 0 0' }}>Tracked revenue activity over selected range</p>
              </div>
              <div style={{ height: '280px', width: '100%' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--primary-color)" stopOpacity={0.8} />
                        <stop offset="95%" stopColor="var(--primary-color)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-color)" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: 'var(--text-secondary)', fontSize: 12 }}
                      tickFormatter={(value) => value >= 10000000 ? `₹${(value / 10000000).toFixed(1)}Cr` : value >= 100000 ? `₹${(value / 100000).toFixed(0)}L` : `₹${(value / 1000).toFixed(0)}k`}
                    />
                    <Tooltip
                      contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: 'var(--shadow-md)' }}
                      formatter={(value: any) => [`₹${Number(value).toLocaleString('en-IN')}`, 'Revenue']}
                    />
                    <Area type="monotone" dataKey="revenue" stroke="var(--primary-color)" strokeWidth={3} fillOpacity={1} fill="url(#colorRevenue)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div style={{ backgroundColor: 'white', padding: '24px', borderRadius: '12px', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-sm)' }}>
              <div style={{ marginBottom: '20px' }}>
                <h3 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                  Lead Volume Trend
                </h3>
                <p style={{ fontSize: '12px', color: '#64748b', margin: '4px 0 0' }}>Inquiries added by period</p>
              </div>
              <div style={{ height: '280px', width: '100%' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-color)" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
                    <Tooltip cursor={{ fill: 'var(--background-color)' }} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: 'var(--shadow-md)' }} />
                    <Bar dataKey="leads" fill="#10b981" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div style={{ marginBottom: '24px' }}>
            <div style={{ backgroundColor: 'white', padding: '24px', borderRadius: '12px', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-sm)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#0f172a', margin: 0 }}>
                    Advisor Deal Breakdown
                  </h3>
                  <p style={{ fontSize: '13px', color: '#64748b', margin: '4px 0 0' }}>
                    Computed live from active deals assigned to team members
                  </p>
                </div>
                <span style={{ fontSize: '12px', fontWeight: 600, color: '#475569', backgroundColor: '#f1f5f9', padding: '4px 12px', borderRadius: '8px' }}>
                  {brokerLeaderboard.length} {brokerLeaderboard.length === 1 ? 'Advisor' : 'Advisors'}
                </span>
              </div>

              {brokerLeaderboard.length === 0 ? (
                <div style={{ padding: '32px 16px', textAlign: 'center', color: '#64748b', fontSize: 14 }}>
                  No deals recorded yet. Create deals in the Deals Pipeline to see advisor performance here.
                </div>
              ) : (
                <div className="responsive-table-scroll touch-scroll-container">
                  <table style={{ width: '100%', minWidth: '640px', borderCollapse: 'collapse', textAlign: 'left' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid #e2e8f0', color: '#64748b', fontSize: '12px', textTransform: 'uppercase' }}>
                        <th style={{ padding: '12px 16px' }}>Advisor</th>
                        <th style={{ padding: '12px 16px' }}>Deals Tracked</th>
                        <th style={{ padding: '12px 16px' }}>Won / Registered</th>
                        <th style={{ padding: '12px 16px' }}>Total Deal Value</th>
                        <th style={{ padding: '12px 16px' }}>Expected Commission</th>
                      </tr>
                    </thead>
                    <tbody>
                      {brokerLeaderboard.map((a, i) => (
                        <tr key={a.name} style={{ borderBottom: i === brokerLeaderboard.length - 1 ? 'none' : '1px solid #f8fafc' }}>
                          <td style={{ padding: '14px 16px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: 'var(--primary-light, #d1fae5)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: 'var(--primary-text, #065f46)' }}>
                              {a.name.substring(0, 2).toUpperCase()}
                            </div>
                            <span style={{ fontWeight: 600, color: '#0f172a' }}>{a.name}</span>
                          </td>
                          <td style={{ padding: '14px 16px', fontWeight: 600, color: '#0f172a' }}>{a.deals}</td>
                          <td style={{ padding: '14px 16px', color: '#475569', fontSize: '13px' }}>{a.wonDeals}</td>
                          <td style={{ padding: '14px 16px', fontWeight: 700, color: 'var(--primary, #059669)' }}>{formatINR(a.volume)}</td>
                          <td style={{ padding: '14px 16px', fontWeight: 700, color: '#16a34a' }}>{formatINR(a.commission)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </>
  );
}
