'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  BuildingIcon,
  CalendarIcon,
  CheckIcon,
  CheckSquareIcon,
  FileTextIcon,
  LockIcon,
  MenuIcon,
  ReceiptIcon,
  TrendingUpIcon,
  UsersIcon,
  WhatsAppIcon,
  XIcon,
  ArrowRightIcon,
  ChevronDownIcon,
} from '@/components/icons/NavIcons';

interface ShowcaseTab {
  id: string;
  label: string;
  eyebrow: string;
  title: string;
  description: string;
  image: string;
  imageAlt: string;
  urlSlug: string;
  points: string[];
}

const SHOWCASE_TABS: ShowcaseTab[] = [
  {
    id: 'today',
    label: 'Today',
    eyebrow: 'Daily Command View',
    title: 'See every pending callback, site visit, and closing deal in 10 seconds',
    description:
      'Open your workspace every morning knowing exactly who needs a call, which site visits are lined up today, and which deals are moving to Token or Registration.',
    image: '/images/tutorials/today.png',
    imageAlt: 'AgentLadders Today workspace showing priority follow-ups, site visits timeline, and deal metrics',
    urlSlug: 'app.agentladders.com/dashboard',
    points: [
      'Pending tasks, buyer callbacks, and today’s visits prioritized in one queue',
      '1-click Call or WhatsApp directly from any follow-up item',
      'Live deal pipeline count and total ₹ brokerage value at a glance',
    ],
  },
  {
    id: 'leads',
    label: 'Inquiries',
    eyebrow: 'Buyer & Tenant Inquiries',
    title: 'Save requirements in ₹ Lakhs or Crores and send matched flats on WhatsApp',
    description:
      'Record budget range, BHK requirement, preferred localities, and urgency. Open the property picker for any inquiry — or enter any phone number — to send a clean WhatsApp shortlist.',
    image: '/images/tutorials/leads.png',
    imageAlt: 'AgentLadders Buyer Inquiries table and WhatsApp portfolio share modal',
    urlSlug: 'app.agentladders.com/dashboard/leads',
    points: [
      'Stores BHK, purpose (Buy / Rent), budget in ₹, and preferred localities',
      'Matches best inventory and saves shared flats back to the client profile',
      'Send curated multi-property pitches directly via WhatsApp or copy to clipboard',
    ],
  },
  {
    id: 'properties',
    label: 'Properties',
    eyebrow: 'Private Inventory & Public Showcase',
    title: 'Keep owner phones private while sharing crisp public property links',
    description:
      'Your internal sheet holds owner mobile numbers, commission terms, and private notes. Public visit links hide all owner details while displaying RERA carpet area, Vastu facing, and parking.',
    image: '/images/tutorials/properties.png',
    imageAlt: 'AgentLadders Property Inventory management screen',
    urlSlug: 'app.agentladders.com/dashboard/properties',
    points: [
      'Separate fields for Owner Contact (private) vs. Public Client Visit Page (/p/...)',
      'Tracks RERA ID, Carpet vs. Built-up Area (sq.ft.), Furnishing, and Vastu Facing',
      'Share multiple matching properties to a client from one picker',
    ],
  },
  {
    id: 'visits',
    label: 'Site Visits',
    eyebrow: 'Scheduled Showings',
    title: 'Coordinate Saturday showings without double-booking or lost feedback',
    description:
      'Book client-property site visits with date, time slot, and pickup details. Update feedback right after the visit and convert interested buyers into tracked deals.',
    image: '/images/tutorials/site-visits.png',
    imageAlt: 'AgentLadders Site Visits scheduling view',
    urlSlug: 'app.agentladders.com/dashboard/site-visits',
    points: [
      'Links each showing directly to both the buyer inquiry and inventory unit',
      'Send visit reminders or property details via WhatsApp before the showing',
      'Track Scheduled, Completed, Rescheduled, or Cancelled feedback history',
    ],
  },
  {
    id: 'deals',
    label: 'Deals & Closing',
    eyebrow: 'Token to Registration',
    title: 'Track offers, tokens, co-broker splits, and payout milestones cleanly',
    description:
      'Follow every active transaction from Offer & Negotiation to Token Received, Agreement, and Registration — so expected brokerage never falls through the cracks.',
    image: '/images/tutorials/deals.png',
    imageAlt: 'AgentLadders Deals pipeline board',
    urlSlug: 'app.agentladders.com/dashboard/deals',
    points: [
      'Built around real Indian stages: Offer, Token Received, Agreement, Registration',
      'Calculates gross commission %, co-broker split, and net receivable automatically',
      'Attach documents, tasks, and invoices to the deal record timeline',
    ],
  },
  {
    id: 'billing',
    label: 'GST Bills & Docs',
    eyebrow: 'Invoices & Legal Templates',
    title: 'Generate GST brokerage invoices and access Indian agreement templates',
    description:
      'Create clean CGST/SGST brokerage bills linked to your closed deals and keep standard Token, Leave & License, and Sale Agreement templates organized alongside record documents.',
    image: '/images/tutorials/invoices.png',
    imageAlt: 'AgentLadders GST Brokerage Invoice screen',
    urlSlug: 'app.agentladders.com/dashboard/invoices',
    points: [
      'Supports 18% GST breakup (9% CGST + 9% SGST), SAC code, and agency bank details',
      'Stores uploaded KYC, RERA sheets, allotment letters, and receipts per record',
      'Complete Related Activity drawer links inquiries, visits, deals, and bills',
    ],
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Capture Buyer Inquiry',
    desc: 'Log name, 10-digit WhatsApp number, BHK need, locality preference, and budget in ₹ Lakhs or Crores in under 20 seconds.',
  },
  {
    step: '02',
    title: 'Pitch Matching Flats on WhatsApp',
    desc: 'Pick 1 or more matching properties from inventory and send one clean message with price, carpet area, and safe public showcase links.',
  },
  {
    step: '03',
    title: 'Run Clean Site Visits',
    desc: 'Schedule showings with exact time slots, remind buyers via WhatsApp, and log feedback immediately while details are fresh.',
  },
  {
    step: '04',
    title: 'Close Token to GST Bill',
    desc: 'Move the buyer into Token Received → Registration, split co-broker brokerage clearly, and issue an itemized GST invoice.',
  },
];

const CORE_CAPABILITIES = [
  {
    icon: LockIcon,
    accent: '#059669',
    bg: '#ecfdf5',
    title: 'Owner Numbers Stay Strictly Private',
    body: 'Never worry about leaking an owner’s mobile number or reserve price. Public /p/... share pages strip internal seller contacts and private brokerage notes automatically.',
  },
  {
    icon: WhatsAppIcon,
    accent: '#16a34a',
    bg: '#f0fdf4',
    title: 'Multi-Property WhatsApp Portfolio',
    body: 'Instead of forwarding 14 unorganized photos and typing prices manually, tick matching properties and send a neat structured summary — even to an unsaved 10-digit number.',
  },
  {
    icon: BuildingIcon,
    accent: '#2563eb',
    bg: '#eff6ff',
    title: 'Built for Indian Realty Fields',
    body: 'Amounts display cleanly in ₹ Lakhs and ₹ Crores alongside RERA Registration ID, Carpet Area vs. Built-up Sq.Ft., Vastu Facing, Parking, and Possession status.',
  },
  {
    icon: TrendingUpIcon,
    accent: '#0f766e',
    bg: '#f0fdfa',
    title: 'Token-to-Registration Deal Tracking',
    body: 'Every transaction tracks Buyer, Owner/Project, Deal Value, Gross Commission %, Co-Broker Split, and stage progress from initial offer through Registry.',
  },
  {
    icon: ReceiptIcon,
    accent: '#d97706',
    bg: '#fffbeb',
    title: '18% GST Brokerage Billing & Templates',
    body: 'Generate clean brokerage invoices with CGST/SGST splits and keep Leave & License, Token Receipt, and Sale Agreement reference templates ready to use.',
  },
  {
    icon: CalendarIcon,
    accent: '#7c3aed',
    bg: '#f5f3ff',
    title: 'Connected Record Timeline',
    body: 'Open any buyer, property, or deal to inspect its Related Activity drawer — connecting site visits, tasks, legal files, and invoices in one timeline.',
  },
];

const COMPARISON_ROWS = [
  {
    feature: 'Buyer & Property Privacy Separation',
    notes: 'Phone gallery + Excel mixes owner phones in forwarded messages',
    generic: 'Needs custom field permissions setup by an admin',
    agentladders: 'Built in — public /p/ links hide owner contact & notes automatically',
  },
  {
    feature: 'Multi-Flat WhatsApp Portfolio Share',
    notes: 'Manual copy-paste and digging through photos every time',
    generic: 'Designed for email campaigns, not Indian WhatsApp brokerage',
    agentladders: '1-click multi-property picker with Share with Anyone number support',
  },
  {
    feature: 'Indian Format (₹ L / Cr, RERA, Vastu)',
    notes: 'Typed inconsistently across sheets',
    generic: 'Built for $ USD and US MLS fields',
    agentladders: 'Native ₹ Lakhs/Crores, RERA Carpet Sq.Ft., Vastu, Possession',
  },
  {
    feature: 'Deal Flow & Co-Broker Commission',
    notes: 'Tracked on paper chits until payout delays happen',
    generic: 'Generic B2B SaaS stages (SQL / Demo / Renewal)',
    agentladders: 'Offer → Token Received → Agreement → Registration + Co-Broker splits',
  },
  {
    feature: 'Brokerage GST Invoice Generation',
    notes: 'Separate billing software or Word templates',
    generic: 'Requires paid ERP plugins',
    agentladders: 'Built-in 9% CGST + 9% SGST billing linked directly to deals',
  },
];

const FAQS = [
  {
    q: 'If I share a property link with a buyer, can they see the property owner’s phone number?',
    a: 'No. Your internal Inventory table keeps Owner Name, Owner Phone, Reserve Price, and internal notes strictly private to your workspace. When you generate a public /p/ showcase link or WhatsApp portfolio message, only buyer-safe specifications (price, BHK, RERA carpet area, amenities, and your contact details) are included.',
  },
  {
    q: 'How does sending properties to someone not saved in Inquiries work?',
    a: 'Inside both Property Inventory and the Inquiries share modal, you can switch to the "Share with Anyone" tab, type any valid 10-digit Indian mobile number or email, pick the matching flats, edit the message preview if needed, and open WhatsApp or copy the message directly.',
  },
  {
    q: 'Can my team use AgentLadders on mobile phones while visiting sites?',
    a: 'Yes. The entire workspace — including Today priorities, Inquiries, Property filters, Site Visits, and Deals — adapts cleanly to mobile browsers with quick Call and WhatsApp actions.',
  },
  {
    q: 'Does it track co-brokerage splits and GST brokerage invoices?',
    a: 'Yes. When creating or updating a Deal, you can record total Deal Value in ₹, gross brokerage percentage or fixed amount, and any co-broker commission split. Once closed, you can raise an itemized invoice with 18% GST breakup (9% CGST + 9% SGST) right inside the Invoices module.',
  },
  {
    q: 'How long does it take to get my office started?',
    a: 'You can create an account and add your first inquiries and properties in minutes — no technical administrator or 2-week onboarding needed. Every screen also includes a built-in interactive Tour and Playbook guide for new team members.',
  },
  {
    q: 'How is billing priced and are there hidden per-WhatsApp fees?',
    a: 'Plans are billed transparently in INR per workspace tier. Sending property portfolios opens WhatsApp directly through your existing WhatsApp / WhatsApp Web — AgentLadders does not charge per-message markups.',
  },
];

export default function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeTabId, setActiveTabId] = useState<string>('today');
  const [annualBilling, setAnnualBilling] = useState(true);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const activeTab = SHOWCASE_TABS.find(t => t.id === activeTabId) || SHOWCASE_TABS[0];

  return (
    <div style={{ backgroundColor: '#ffffff', color: '#0f172a', fontFamily: 'var(--font-family)', minHeight: '100vh', overflowX: 'hidden' }}>

      {/* ─── NAVIGATION HEADER ──────────────────────────────────────────────── */}
      <header style={{
        position: 'sticky',
        top: 0,
        zIndex: 50,
        backgroundColor: 'rgba(255, 255, 255, 0.94)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid #e2e8f0',
      }}>
        <div style={{
          maxWidth: 1240,
          margin: '0 auto',
          padding: '0 24px',
          height: 68,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
        }}>
          <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none' }}>
            <div style={{
              width: 34,
              height: 34,
              borderRadius: 9,
              backgroundColor: '#059669',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              fontWeight: 800,
              fontSize: 16,
              letterSpacing: '-0.03em',
            }}>
              A
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
              <span style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', letterSpacing: '-0.03em' }}>
                AgentLadders
              </span>
              <span className="hide-on-mobile" style={{ fontSize: 11.5, fontWeight: 700, color: '#64748b', letterSpacing: '0.02em' }}>
                Real Estate CRM
              </span>
            </div>
          </Link>

          <nav className="hide-on-mobile" style={{ display: 'flex', alignItems: 'center', gap: 28, fontSize: 14, fontWeight: 600 }}>
            <a href="#showcase" style={{ color: '#475569', textDecoration: 'none' }}>Product Tour</a>
            <a href="#workflow" style={{ color: '#475569', textDecoration: 'none' }}>Workflow</a>
            <a href="#features" style={{ color: '#475569', textDecoration: 'none' }}>Capabilities</a>
            <a href="#compare" style={{ color: '#475569', textDecoration: 'none' }}>Compare</a>
            <a href="#pricing" style={{ color: '#475569', textDecoration: 'none' }}>Pricing</a>
            <a href="#faq" style={{ color: '#475569', textDecoration: 'none' }}>FAQ</a>
          </nav>

          <div className="hide-on-mobile" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Link href="/login" style={{
              padding: '9px 16px',
              borderRadius: 8,
              color: '#0f172a',
              fontSize: 14,
              fontWeight: 600,
              textDecoration: 'none',
              border: '1px solid #e2e8f0',
              backgroundColor: '#ffffff',
            }}>
              Sign In
            </Link>
            <Link href="/signup" style={{
              padding: '9px 18px',
              borderRadius: 8,
              backgroundColor: '#059669',
              color: '#ffffff',
              fontSize: 14,
              fontWeight: 700,
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
            }}>
              <span>Create Free Account</span>
              <ArrowRightIcon size={14} color="#ffffff" />
            </Link>
          </div>

          <button
            className="show-on-mobile"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle Menu"
            style={{
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              color: '#0f172a',
              cursor: 'pointer',
              padding: 8,
              borderRadius: 8,
            }}
          >
            {mobileMenuOpen ? <XIcon size={20} /> : <MenuIcon size={20} />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div style={{
            padding: '16px 24px 24px',
            borderTop: '1px solid #e2e8f0',
            backgroundColor: '#ffffff',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
          }}>
            <a href="#showcase" onClick={() => setMobileMenuOpen(false)} style={{ color: '#0f172a', fontWeight: 600, fontSize: 15, textDecoration: 'none' }}>Product Tour</a>
            <a href="#workflow" onClick={() => setMobileMenuOpen(false)} style={{ color: '#0f172a', fontWeight: 600, fontSize: 15, textDecoration: 'none' }}>Workflow</a>
            <a href="#features" onClick={() => setMobileMenuOpen(false)} style={{ color: '#0f172a', fontWeight: 600, fontSize: 15, textDecoration: 'none' }}>Capabilities</a>
            <a href="#pricing" onClick={() => setMobileMenuOpen(false)} style={{ color: '#0f172a', fontWeight: 600, fontSize: 15, textDecoration: 'none' }}>Pricing</a>
            <a href="#faq" onClick={() => setMobileMenuOpen(false)} style={{ color: '#0f172a', fontWeight: 600, fontSize: 15, textDecoration: 'none' }}>FAQ</a>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, paddingTop: 8 }}>
              <Link href="/login" style={{
                padding: '11px',
                borderRadius: 8,
                border: '1px solid #cbd5e1',
                textAlign: 'center',
                fontWeight: 700,
                color: '#0f172a',
                textDecoration: 'none',
                fontSize: 14,
              }}>Sign In</Link>
              <Link href="/signup" style={{
                padding: '11px',
                borderRadius: 8,
                backgroundColor: '#059669',
                textAlign: 'center',
                fontWeight: 700,
                color: '#ffffff',
                textDecoration: 'none',
                fontSize: 14,
              }}>Start Free</Link>
            </div>
          </div>
        )}
      </header>

      {/* ─── HERO + REAL WORKSPACE PREVIEW ──────────────────────────────────── */}
      <section style={{
        backgroundColor: '#f8fafc',
        borderBottom: '1px solid #e2e8f0',
        padding: '64px 24px 72px',
        backgroundImage: 'radial-gradient(#cbd5e1 1px, transparent 1px)',
        backgroundSize: '24px 24px',
      }}>
        <div style={{ maxWidth: 1180, margin: '0 auto' }}>
          <div style={{ maxWidth: 820, margin: '0 auto', textAlign: 'center' }}>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '6px 14px',
              borderRadius: 999,
              backgroundColor: '#ffffff',
              border: '1px solid #cbd5e1',
              fontSize: 12.5,
              fontWeight: 700,
              color: '#0f172a',
              marginBottom: 22,
              boxShadow: '0 1px 2px rgba(15, 23, 42, 0.04)',
            }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#059669' }} />
              <span>Built for Indian Real Estate Brokers, Channel Partners & Leasing Teams</span>
            </div>

            <h1 className="mobile-text-4xl" style={{
              fontSize: 52,
              fontWeight: 800,
              lineHeight: 1.08,
              letterSpacing: '-0.035em',
              color: '#0f172a',
              margin: '0 0 20px',
            }}>
              Run every buyer inquiry, flat inventory, and closing deal outside WhatsApp clutter.
            </h1>

            <p style={{
              fontSize: 18,
              lineHeight: 1.6,
              color: '#475569',
              margin: '0 auto 30px',
              maxWidth: 680,
              fontWeight: 500,
            }}>
              AgentLadders gives brokerage teams one structured workspace to store buyer budgets in ₹ Lakhs/Crores, keep owner phone numbers private, send multi-property WhatsApp shortlists, schedule site visits, and close deals with GST billing.
            </p>

            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 20 }}>
              <Link href="/signup" style={{
                padding: '13px 26px',
                borderRadius: 10,
                backgroundColor: '#059669',
                color: '#ffffff',
                fontSize: 15.5,
                fontWeight: 700,
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                boxShadow: '0 4px 12px rgba(5, 150, 105, 0.22)',
              }}>
                <span>Start Free Workspace</span>
                <ArrowRightIcon size={16} color="#ffffff" />
              </Link>
              <a href="#showcase" style={{
                padding: '13px 24px',
                borderRadius: 10,
                backgroundColor: '#ffffff',
                color: '#0f172a',
                border: '1px solid #cbd5e1',
                fontSize: 15.5,
                fontWeight: 700,
                textDecoration: 'none',
              }}>
                Inspect Live CRM Screens
              </a>
            </div>

            <div style={{
              display: 'flex',
              justifyContent: 'center',
              flexWrap: 'wrap',
              gap: '8px 22px',
              fontSize: 13,
              fontWeight: 600,
              color: '#64748b',
            }}>
              <span>✓ Owner Contacts Hidden on Public Links</span>
              <span>✓ Native ₹ Lakhs & ₹ Crores Formatting</span>
              <span>✓ RERA Carpet Area & 18% GST Invoices</span>
            </div>
          </div>

          {/* ── INTERACTIVE PRODUCT SHOWCASE INSIDE HERO ── */}
          <div id="showcase" style={{ marginTop: 48 }}>
            {/* Module Switcher Tabs */}
            <div style={{
              display: 'flex',
              justifyContent: 'center',
              flexWrap: 'wrap',
              gap: 8,
              marginBottom: 18,
            }}>
              {SHOWCASE_TABS.map(tab => {
                const active = tab.id === activeTab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTabId(tab.id)}
                    style={{
                      padding: '9px 16px',
                      borderRadius: 9,
                      border: active ? '1px solid #0f172a' : '1px solid #cbd5e1',
                      backgroundColor: active ? '#0f172a' : '#ffffff',
                      color: active ? '#ffffff' : '#334155',
                      fontSize: 13.5,
                      fontWeight: 700,
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Clean Split Frame: Concrete Explanation + Actual App Screenshot */}
            <div style={{
              backgroundColor: '#ffffff',
              borderRadius: 18,
              border: '1px solid #cbd5e1',
              boxShadow: '0 24px 48px -16px rgba(15, 23, 42, 0.12)',
              overflow: 'hidden',
            }}>
              {/* Browser Window Bar */}
              <div style={{
                padding: '11px 18px',
                backgroundColor: '#f1f5f9',
                borderBottom: '1px solid #e2e8f0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
              }}>
                <div style={{ display: 'flex', gap: 7, alignItems: 'center' }}>
                  <span style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: '#cbd5e1' }} />
                  <span style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: '#cbd5e1' }} />
                  <span style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: '#cbd5e1' }} />
                </div>
                <div style={{
                  fontSize: 12,
                  fontWeight: 600,
                  color: '#475569',
                  backgroundColor: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: 6,
                  padding: '4px 14px',
                  fontFamily: 'monospace',
                }}>
                  {activeTab.urlSlug}
                </div>
                <Link href="/signup" style={{ fontSize: 12, fontWeight: 700, color: '#059669', textDecoration: 'none' }} className="hide-on-mobile">
                  Open this view →
                </Link>
              </div>

              <div className="mobile-col" style={{
                display: 'grid',
                gridTemplateColumns: '340px 1fr',
                alignItems: 'stretch',
              }}>
                {/* Left Concrete Spec Column */}
                <div style={{
                  padding: '28px 26px',
                  borderRight: '1px solid #e2e8f0',
                  backgroundColor: '#ffffff',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 20,
                }}>
                  <div>
                    <div style={{
                      fontSize: 11.5,
                      fontWeight: 800,
                      textTransform: 'uppercase',
                      letterSpacing: '0.07em',
                      color: '#059669',
                      marginBottom: 8,
                    }}>
                      {activeTab.eyebrow}
                    </div>
                    <h2 style={{
                      fontSize: 21,
                      fontWeight: 800,
                      lineHeight: 1.25,
                      color: '#0f172a',
                      margin: '0 0 12px',
                      letterSpacing: '-0.02em',
                    }}>
                      {activeTab.title}
                    </h2>
                    <p style={{
                      fontSize: 14,
                      lineHeight: 1.6,
                      color: '#475569',
                      margin: '0 0 20px',
                    }}>
                      {activeTab.description}
                    </p>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
                      {activeTab.points.map((point, idx) => (
                        <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: 9 }}>
                          <span style={{
                            width: 19,
                            height: 19,
                            borderRadius: 6,
                            backgroundColor: '#ecfdf5',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                            marginTop: 1,
                          }}>
                            <CheckIcon size={12} color="#059669" />
                          </span>
                          <span style={{ fontSize: 13.5, lineHeight: 1.45, color: '#1e293b', fontWeight: 500 }}>
                            {point}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div style={{ paddingTop: 14, borderTop: '1px solid #f1f5f9' }}>
                    <Link href="/signup" style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      fontSize: 13.5,
                      fontWeight: 700,
                      color: '#059669',
                      textDecoration: 'none',
                    }}>
                      <span>Try {activeTab.label} free</span>
                      <ArrowRightIcon size={14} color="#059669" />
                    </Link>
                  </div>
                </div>

                {/* Right Real Product Screenshot */}
                <div style={{
                  backgroundColor: '#f8fafc',
                  padding: '20px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                  <img
                    src={activeTab.image}
                    alt={activeTab.imageAlt}
                    style={{
                      width: '100%',
                      height: 'auto',
                      maxHeight: 520,
                      objectFit: 'contain',
                      borderRadius: 10,
                      border: '1px solid #e2e8f0',
                      boxShadow: '0 10px 24px rgba(15, 23, 42, 0.08)',
                      backgroundColor: '#ffffff',
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── 4-STEP REAL DEAL WORKFLOW ──────────────────────────────────────── */}
      <section id="workflow" style={{ padding: '80px 24px', backgroundColor: '#ffffff', borderBottom: '1px solid #e2e8f0' }}>
        <div style={{ maxWidth: 1180, margin: '0 auto' }}>
          <div style={{ maxWidth: 680, marginBottom: 44 }}>
            <div style={{ fontSize: 12, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#059669', marginBottom: 8 }}>
              How It Works Daily
            </div>
            <h2 className="mobile-text-3xl" style={{ fontSize: 34, fontWeight: 800, letterSpacing: '-0.03em', color: '#0f172a', margin: '0 0 12px' }}>
              One straight line from first phone call to collected brokerage.
            </h2>
            <p style={{ fontSize: 16, lineHeight: 1.6, color: '#475569', margin: 0 }}>
              Every module in AgentLadders connects to the next step of an Indian property transaction — with zero redundant typing.
            </p>
          </div>

          <div className="responsive-grid-4">
            {WORKFLOW_STEPS.map(item => (
              <div key={item.step} style={{
                padding: '24px 22px',
                borderRadius: 14,
                border: '1px solid #e2e8f0',
                backgroundColor: '#f8fafc',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}>
                <div style={{
                  fontSize: 12.5,
                  fontWeight: 800,
                  color: '#059669',
                  backgroundColor: '#ecfdf5',
                  border: '1px solid #a7f3d0',
                  width: 'fit-content',
                  padding: '3px 9px',
                  borderRadius: 6,
                }}>
                  STEP {item.step}
                </div>
                <h3 style={{ fontSize: 17, fontWeight: 800, color: '#0f172a', margin: 0 }}>
                  {item.title}
                </h3>
                <p style={{ fontSize: 13.8, lineHeight: 1.58, color: '#475569', margin: 0 }}>
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── CAPABILITIES GRID ──────────────────────────────────────────────── */}
      <section id="features" style={{ padding: '80px 24px', backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
        <div style={{ maxWidth: 1180, margin: '0 auto' }}>
          <div style={{ maxWidth: 680, marginBottom: 44 }}>
            <div style={{ fontSize: 12, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#059669', marginBottom: 8 }}>
              Practical Capabilities
            </div>
            <h2 className="mobile-text-3xl" style={{ fontSize: 34, fontWeight: 800, letterSpacing: '-0.03em', color: '#0f172a', margin: '0 0 12px' }}>
              Designed around real brokerage problems, not generic templates.
            </h2>
            <p style={{ fontSize: 16, lineHeight: 1.6, color: '#475569', margin: 0 }}>
              Every detail below is already working inside the dashboard — tested for residential, commercial, and leasing advisory.
            </p>
          </div>

          <div className="responsive-grid-3" style={{ gap: 20 }}>
            {CORE_CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <div key={cap.title} style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: 16,
                  padding: '26px 24px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                }}>
                  <div style={{
                    width: 40,
                    height: 40,
                    borderRadius: 10,
                    backgroundColor: cap.bg,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                    <Icon size={20} color={cap.accent} />
                  </div>
                  <h3 style={{ fontSize: 17.5, fontWeight: 800, color: '#0f172a', margin: 0 }}>
                    {cap.title}
                  </h3>
                  <p style={{ fontSize: 14.2, lineHeight: 1.6, color: '#475569', margin: 0 }}>
                    {cap.body}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ─── FACTUAL COMPARISON TABLE ───────────────────────────────────────── */}
      <section id="compare" style={{ padding: '80px 24px', backgroundColor: '#ffffff', borderBottom: '1px solid #e2e8f0' }}>
        <div style={{ maxWidth: 1180, margin: '0 auto' }}>
          <div style={{ maxWidth: 680, marginBottom: 36 }}>
            <div style={{ fontSize: 12, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#059669', marginBottom: 8 }}>
              Clear Comparison
            </div>
            <h2 className="mobile-text-3xl" style={{ fontSize: 34, fontWeight: 800, letterSpacing: '-0.03em', color: '#0f172a', margin: '0 0 12px' }}>
              Why spreadsheets and generic CRMs fall short for Indian brokers.
            </h2>
          </div>

          <div style={{
            border: '1px solid #e2e8f0',
            borderRadius: 16,
            overflowX: 'auto',
            backgroundColor: '#ffffff',
          }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 740, textAlign: 'left' }}>
              <thead>
                <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                  <th style={{ padding: '16px 20px', fontSize: 13, fontWeight: 800, color: '#0f172a', width: '24%' }}>Workflow Need</th>
                  <th style={{ padding: '16px 20px', fontSize: 13, fontWeight: 700, color: '#64748b', width: '25%' }}>WhatsApp + Excel Sheets</th>
                  <th style={{ padding: '16px 20px', fontSize: 13, fontWeight: 700, color: '#64748b', width: '25%' }}>Generic Sales CRMs</th>
                  <th style={{ padding: '16px 20px', fontSize: 13, fontWeight: 800, color: '#059669', backgroundColor: '#ecfdf5', width: '26%' }}>AgentLadders</th>
                </tr>
              </thead>
              <tbody>
                {COMPARISON_ROWS.map((row, idx) => (
                  <tr key={row.feature} style={{ borderBottom: idx === COMPARISON_ROWS.length - 1 ? 'none' : '1px solid #f1f5f9' }}>
                    <td style={{ padding: '16px 20px', fontSize: 14, fontWeight: 700, color: '#0f172a', verticalAlign: 'top' }}>
                      {row.feature}
                    </td>
                    <td style={{ padding: '16px 20px', fontSize: 13.5, color: '#64748b', lineHeight: 1.5, verticalAlign: 'top' }}>
                      {row.notes}
                    </td>
                    <td style={{ padding: '16px 20px', fontSize: 13.5, color: '#64748b', lineHeight: 1.5, verticalAlign: 'top' }}>
                      {row.generic}
                    </td>
                    <td style={{ padding: '16px 20px', fontSize: 13.5, fontWeight: 600, color: '#065f46', backgroundColor: '#f0fdf4', lineHeight: 1.5, verticalAlign: 'top' }}>
                      ✓ {row.agentladders}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ─── TRANSPARENT PRICING ────────────────────────────────────────────── */}
      <section id="pricing" style={{ padding: '80px 24px', backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
        <div style={{ maxWidth: 1180, margin: '0 auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 20, marginBottom: 40 }}>
            <div>
              <div style={{ fontSize: 12, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#059669', marginBottom: 8 }}>
                Pricing in INR
              </div>
              <h2 className="mobile-text-3xl" style={{ fontSize: 34, fontWeight: 800, letterSpacing: '-0.03em', color: '#0f172a', margin: 0 }}>
                Simple workspace plans. No per-WhatsApp markups.
              </h2>
            </div>

            <div style={{
              display: 'inline-flex',
              padding: 4,
              borderRadius: 10,
              backgroundColor: '#e2e8f0',
              gap: 4,
            }}>
              <button
                type="button"
                onClick={() => setAnnualBilling(false)}
                style={{
                  padding: '8px 16px',
                  borderRadius: 8,
                  border: 'none',
                  backgroundColor: !annualBilling ? '#ffffff' : 'transparent',
                  color: '#0f172a',
                  fontSize: 13.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setAnnualBilling(true)}
                style={{
                  padding: '8px 16px',
                  borderRadius: 8,
                  border: 'none',
                  backgroundColor: annualBilling ? '#ffffff' : 'transparent',
                  color: '#0f172a',
                  fontSize: 13.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Annual (Save 20%)
              </button>
            </div>
          </div>

          <div className="responsive-grid-3" style={{ gap: 20, alignItems: 'stretch' }}>
            {/* Plan 1: Solo Broker */}
            <div style={{
              backgroundColor: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: 16,
              padding: '28px 26px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#64748b', marginBottom: 6 }}>Solo Advisor</div>
                <h3 style={{ fontSize: 22, fontWeight: 800, color: '#0f172a', margin: '0 0 14px' }}>Starter</h3>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginBottom: 14 }}>
                  <span style={{ fontSize: 36, fontWeight: 800, color: '#0f172a' }}>
                    ₹{annualBilling ? '1,599' : '1,999'}
                  </span>
                  <span style={{ fontSize: 14, color: '#64748b', fontWeight: 600 }}>/ month</span>
                </div>
                <p style={{ fontSize: 13.5, color: '#475569', lineHeight: 1.5, margin: '0 0 22px' }}>
                  For independent brokers handling residential resale, rentals, and builder leads.
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13.5, color: '#1e293b', marginBottom: 28 }}>
                  <span>✓ 1 User Workspace</span>
                  <span>✓ Buyers, Properties & Site Visits</span>
                  <span>✓ Public /p/ Showcase Links (Owner Info Hidden)</span>
                  <span>✓ WhatsApp Multi-Property Picker</span>
                  <span>✓ GST Invoice Generator</span>
                </div>
              </div>

              <Link href={`/signup?plan=starter${annualBilling ? '&billing=annual' : ''}`} style={{
                padding: '12px',
                borderRadius: 9,
                border: '1px solid #cbd5e1',
                backgroundColor: '#ffffff',
                color: '#0f172a',
                textAlign: 'center',
                fontWeight: 700,
                fontSize: 14,
                textDecoration: 'none',
              }}>
                Start with Starter
              </Link>
            </div>

            {/* Plan 2: Brokerage Team */}
            <div style={{
              backgroundColor: '#0f172a',
              color: '#ffffff',
              border: '2px solid #059669',
              borderRadius: 16,
              padding: '28px 26px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: '#34d399' }}>Recommended for Offices</span>
                  <span style={{ fontSize: 11, fontWeight: 800, backgroundColor: '#059669', color: '#ffffff', padding: '3px 8px', borderRadius: 999 }}>
                    MOST POPULAR
                  </span>
                </div>
                <h3 style={{ fontSize: 22, fontWeight: 800, color: '#ffffff', margin: '0 0 14px' }}>Pro Agency</h3>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginBottom: 14 }}>
                  <span style={{ fontSize: 36, fontWeight: 800, color: '#ffffff' }}>
                    ₹{annualBilling ? '3,999' : '4,999'}
                  </span>
                  <span style={{ fontSize: 14, color: '#94a3b8', fontWeight: 600 }}>/ month</span>
                </div>
                <p style={{ fontSize: 13.5, color: '#cbd5e1', lineHeight: 1.5, margin: '0 0 22px' }}>
                  For growing brokerage teams sharing inventory and coordinating multiple closings.
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13.5, color: '#e2e8f0', marginBottom: 28 }}>
                  <span>✓ Up to 5 Team Agents</span>
                  <span>✓ Everything in Starter</span>
                  <span>✓ Token-to-Registration Deals + Co-Broker Splits</span>
                  <span>✓ Related Activity History across All Records</span>
                  <span>✓ Pre-vetted Indian Agreement Templates & Docs</span>
                </div>
              </div>

              <Link href={`/signup?plan=pro${annualBilling ? '&billing=annual' : ''}`} style={{
                padding: '12px',
                borderRadius: 9,
                backgroundColor: '#059669',
                color: '#ffffff',
                textAlign: 'center',
                fontWeight: 700,
                fontSize: 14,
                textDecoration: 'none',
              }}>
                Start Pro Agency Trial
              </Link>
            </div>

            {/* Plan 3: Firm */}
            <div style={{
              backgroundColor: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: 16,
              padding: '28px 26px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#64748b', marginBottom: 6 }}>Multi-Desk Advisory</div>
                <h3 style={{ fontSize: 22, fontWeight: 800, color: '#0f172a', margin: '0 0 14px' }}>Enterprise Brokerage</h3>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginBottom: 14 }}>
                  <span style={{ fontSize: 36, fontWeight: 800, color: '#0f172a' }}>
                    ₹{annualBilling ? '9,599' : '11,999'}
                  </span>
                  <span style={{ fontSize: 14, color: '#64748b', fontWeight: 600 }}>/ month</span>
                </div>
                <p style={{ fontSize: 13.5, color: '#475569', lineHeight: 1.5, margin: '0 0 22px' }}>
                  For channel partners and larger brokerage firms managing multiple sales desks.
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13.5, color: '#1e293b', marginBottom: 28 }}>
                  <span>✓ Unlimited Team Seats</span>
                  <span>✓ Role & Workspace Isolation</span>
                  <span>✓ Full Inquiry, Site Visit & Closing Analytics</span>
                  <span>✓ Priority Onboarding Support</span>
                  <span>✓ Dedicated Data Export Access</span>
                </div>
              </div>

              <Link href={`/signup?plan=enterprise${annualBilling ? '&billing=annual' : ''}`} style={{
                padding: '12px',
                borderRadius: 9,
                border: '1px solid #cbd5e1',
                backgroundColor: '#ffffff',
                color: '#0f172a',
                textAlign: 'center',
                fontWeight: 700,
                fontSize: 14,
                textDecoration: 'none',
              }}>
                Create Firm Workspace
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ─── FAQ ────────────────────────────────────────────────────────────── */}
      <section id="faq" style={{ padding: '80px 24px', backgroundColor: '#ffffff', borderBottom: '1px solid #e2e8f0' }}>
        <div style={{ maxWidth: 820, margin: '0 auto' }}>
          <div style={{ marginBottom: 36 }}>
            <div style={{ fontSize: 12, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#059669', marginBottom: 8 }}>
              Common Questions
            </div>
            <h2 className="mobile-text-3xl" style={{ fontSize: 32, fontWeight: 800, letterSpacing: '-0.03em', color: '#0f172a', margin: 0 }}>
              Straight answers before you switch.
            </h2>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} style={{
                  border: '1px solid #e2e8f0',
                  borderRadius: 12,
                  backgroundColor: isOpen ? '#f8fafc' : '#ffffff',
                  overflow: 'hidden',
                }}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    style={{
                      width: '100%',
                      padding: '18px 20px',
                      backgroundColor: 'transparent',
                      border: 'none',
                      textAlign: 'left',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 16,
                      cursor: 'pointer',
                      fontSize: 15.5,
                      fontWeight: 700,
                      color: '#0f172a',
                    }}
                  >
                    <span>{item.q}</span>
                    <ChevronDownIcon
                      size={18}
                      color="#64748b"
                      style={{ transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.15s ease', flexShrink: 0 }}
                    />
                  </button>
                  {isOpen && (
                    <div style={{ padding: '0 20px 18px', fontSize: 14.2, lineHeight: 1.65, color: '#475569' }}>
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ─── FINAL CTA ──────────────────────────────────────────────────────── */}
      <section style={{ padding: '72px 24px', backgroundColor: '#0f172a', color: '#ffffff' }}>
        <div style={{ maxWidth: 820, margin: '0 auto', textAlign: 'center' }}>
          <h2 className="mobile-text-3xl" style={{ fontSize: 36, fontWeight: 800, letterSpacing: '-0.03em', margin: '0 0 14px', color: '#ffffff' }}>
            Keep every client, flat, visit, and commission in one reliable place.
          </h2>
          <p style={{ fontSize: 16.5, lineHeight: 1.6, color: '#94a3b8', margin: '0 auto 28px', maxWidth: 600 }}>
            Start organizing your active buyer inquiries and property stock today — open to single brokers and full channel partner teams.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
            <Link href="/signup" style={{
              padding: '13px 26px',
              borderRadius: 10,
              backgroundColor: '#059669',
              color: '#ffffff',
              fontSize: 15,
              fontWeight: 700,
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
            }}>
              <span>Create Free Workspace</span>
              <ArrowRightIcon size={16} color="#ffffff" />
            </Link>
            <Link href="/login" style={{
              padding: '13px 24px',
              borderRadius: 10,
              backgroundColor: 'rgba(255, 255, 255, 0.08)',
              border: '1px solid rgba(255, 255, 255, 0.16)',
              color: '#ffffff',
              fontSize: 15,
              fontWeight: 700,
              textDecoration: 'none',
            }}>
              Sign In to Dashboard
            </Link>
          </div>
        </div>
      </section>

      {/* ─── FOOTER ─────────────────────────────────────────────────────────── */}
      <footer style={{ backgroundColor: '#020617', color: '#94a3b8', padding: '48px 24px 32px', fontSize: 13.5 }}>
        <div style={{ maxWidth: 1180, margin: '0 auto' }}>
          <div className="mobile-col" style={{
            display: 'grid',
            gridTemplateColumns: '1.6fr 1fr 1fr 1fr',
            gap: 32,
            marginBottom: 40,
          }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                <div style={{
                  width: 30,
                  height: 30,
                  borderRadius: 8,
                  backgroundColor: '#059669',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#ffffff',
                  fontWeight: 800,
                  fontSize: 15,
                }}>
                  A
                </div>
                <span style={{ fontSize: 17, fontWeight: 800, color: '#ffffff' }}>AgentLadders</span>
              </div>
              <p style={{ lineHeight: 1.6, color: '#94a3b8', margin: 0, maxWidth: 280 }}>
                Real estate CRM built for Indian brokerage workflows — buyer inquiries, protected property links, site visits, deals, and GST billing.
              </p>
            </div>

            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#ffffff', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 12 }}>
                CRM Modules
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <Link href="/dashboard" style={{ color: '#94a3b8', textDecoration: 'none' }}>Today Workspace</Link>
                <Link href="/dashboard/leads" style={{ color: '#94a3b8', textDecoration: 'none' }}>Inquiries & Shortlists</Link>
                <Link href="/dashboard/properties" style={{ color: '#94a3b8', textDecoration: 'none' }}>Property Inventory</Link>
                <Link href="/dashboard/site-visits" style={{ color: '#94a3b8', textDecoration: 'none' }}>Site Visits</Link>
                <Link href="/dashboard/deals" style={{ color: '#94a3b8', textDecoration: 'none' }}>Deals Pipeline</Link>
              </div>
            </div>

            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#ffffff', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 12 }}>
                Operations
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <Link href="/dashboard/invoices" style={{ color: '#94a3b8', textDecoration: 'none' }}>GST Invoices</Link>
                <Link href="/dashboard/documents" style={{ color: '#94a3b8', textDecoration: 'none' }}>Documents & Templates</Link>
                <Link href="/dashboard/tasks" style={{ color: '#94a3b8', textDecoration: 'none' }}>Follow-up Tasks</Link>
                <Link href="/dashboard/tutorial" style={{ color: '#94a3b8', textDecoration: 'none' }}>Playbook &amp; Tutorials</Link>
              </div>
            </div>

            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#ffffff', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 12 }}>
                Account & Help
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <Link href="/login" style={{ color: '#94a3b8', textDecoration: 'none' }}>Sign In</Link>
                <Link href="/signup" style={{ color: '#94a3b8', textDecoration: 'none' }}>Create Account</Link>
                <Link href="/help" style={{ color: '#94a3b8', textDecoration: 'none' }}>Help & Support</Link>
                <Link href="/privacy" style={{ color: '#94a3b8', textDecoration: 'none' }}>Privacy Policy</Link>
                <Link href="/terms" style={{ color: '#94a3b8', textDecoration: 'none' }}>Terms of Service</Link>
              </div>
            </div>
          </div>

          <div style={{
            borderTop: '1px solid rgba(255,255,255,0.08)',
            paddingTop: 22,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
          }}>
            <div>© {new Date().getFullYear()} AgentLadders. All rights reserved.</div>
            <div style={{ display: 'flex', gap: 20 }}>
              <Link href="/privacy" style={{ color: '#94a3b8', textDecoration: 'none' }}>Privacy</Link>
              <Link href="/terms" style={{ color: '#94a3b8', textDecoration: 'none' }}>Terms</Link>
              <Link href="/help" style={{ color: '#94a3b8', textDecoration: 'none' }}>Help</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
