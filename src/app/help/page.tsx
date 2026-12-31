'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  SearchIcon,
  FileTextIcon,
  ShieldIcon,
  CompassIcon,
  MessageCircleIcon,
  WhatsAppIcon,
  ArrowRightIcon,
  LockIcon,
  HelpCircleIcon
} from '@/components/icons/NavIcons';

const BEGINNER_JOURNEY = [
  {
    step: '1',
    title: 'Save Buyer Call (Inquiries)',
    desc: 'Click + Add Inquiry, type Name + 10-digit Mobile. We automatically warn you if that number already exists!',
    color: '#2563eb'
  },
  {
    step: '2',
    title: 'Pick Flats & Send on WhatsApp',
    desc: 'Tap the green WhatsApp icon on any buyer row, tick matching flats, and send to your Client OR Share with Anyone.',
    color: '#16a34a'
  },
  {
    step: '3',
    title: 'Book & Track Site Visits',
    desc: 'View Today, Upcoming, and Past tours cleanly in one click. No confusing filters!',
    color: '#059669'
  },
  {
    step: '4',
    title: 'Convert to Deal & Lock Flat',
    desc: 'Click Convert to Deal on any visit. Moving a deal to Token Paid or Closed Won locks the property status automatically.',
    color: '#d97706'
  },
  {
    step: '5',
    title: 'Create GST Invoice in 1 Click',
    desc: 'Click Invoice on any Deal card to open a pre-filled SAC 997221 brokerage bill ready to print or share.',
    color: '#7c3aed'
  }
];

const COLOR_CHEATSHEET = [
  { badge: 'Green Buttons', bg: '#ecfdf5', border: '#a7f3d0', text: '#065f46', meaning: 'Add something new, Save a form, or Send on WhatsApp' },
  { badge: 'Blue Buttons', bg: '#eff6ff', border: '#bfdbfe', text: '#1d4ed8', meaning: 'Share link, Convert to Deal, or Open Google Maps' },
  { badge: 'Orange Vault Box', bg: '#fff7ed', border: '#fed7aa', text: '#c2410c', meaning: 'Private Owner / Watchman Key notes — NEVER shared with buyers' },
  { badge: 'Yellow Alert Banner', bg: '#fffbeb', border: '#fcd34d', text: '#92400e', meaning: 'Helpful warning (like Duplicate 10-digit mobile number found)' },
  { badge: 'Red Badges', bg: '#fef2f2', border: '#fecaca', text: '#b91c1c', meaning: 'Overdue tasks or Delete button (always asks "Are you sure?")' }
];

const VISUAL_TOUR_CARDS = [
  {
    title: 'Today Home Screen',
    caption: 'Your daily checklist with + Add Inquiry, Add Property, Book Site Visit & Work Queue.',
    image: '/images/tutorials/today.png'
  },
  {
    title: 'WhatsApp Property Picker',
    caption: 'Pick matched flats, preview the text, or switch to Share with Anyone.',
    image: '/images/tutorials/modals/leads-whatsapp.png'
  },
  {
    title: 'Site Visits (Today / Upcoming / Past)',
    caption: 'Simple 3-tab schedule, List or Calendar view, and 1-click Convert to Deal.',
    image: '/images/tutorials/site-visits.png'
  },
  {
    title: 'Document Viewer & Share on Top',
    caption: 'Open PDFs & KYC inside the app, and click Share to open Share & Distribute right on top.',
    image: '/images/tutorials/modals/documents-share.png'
  }
];

export default function HelpCenterPage() {
  const [search, setSearch] = useState('');

  const helpTopics = [
    {
      title: 'Step-by-Step Playbook & Picture Guide',
      description: 'Every screen, icon, button, and popup explained like a first-time user with fresh live screenshots and clickable number pins.',
      icon: <CompassIcon size={24} color="#059669" />,
      link: '/dashboard/tutorial',
      badge: 'Best Place to Learn',
      cta: 'Open Picture Playbook →'
    },
    {
      title: 'WhatsApp Shortlists & Share with Anyone',
      description: 'Learn how to pick Best Match flats for a buyer or send listings/documents to any new phone number without saving them first.',
      icon: <WhatsAppIcon size={24} color="#059669" />,
      link: '/dashboard/tutorial',
      badge: 'WhatsApp Made Easy',
      cta: 'See WhatsApp Guide →'
    },
    {
      title: 'Ready Indian Real Estate Contracts',
      description: 'Copy or print 11-Month Leave & License, 1–2% Broker Commission Mandate, 50:50 Co-Broker MoU, Builder CP Agreement, and NCNDA.',
      icon: <FileTextIcon size={24} color="#059669" />,
      link: '/dashboard/support',
      badge: 'Copy & Print',
      cta: 'Open Legal Forms →'
    },
    {
      title: 'Raise a Help Ticket (Support Desk)',
      description: 'Stuck on GST invoices, 2FA, or adding staff? Write straight to Support HQ inside your dashboard and track replies.',
      icon: <MessageCircleIcon size={24} color="#059669" />,
      link: '/dashboard/support',
      badge: 'Direct Support',
      cta: 'Open Support Tickets →'
    },
    {
      title: 'Terms of Service & RERA Rules',
      description: 'Plain-English rules covering Section 4(2) RERA Carpet Area disclosures and agency terms.',
      icon: <ShieldIcon size={24} color="#059669" />,
      link: '/terms',
      badge: 'RERA Rules',
      cta: 'Read Terms →'
    },
    {
      title: 'Privacy Policy & Owner Number Safety',
      description: 'How AgentLadders keeps your landlord numbers, watchman key info, and client lists private under India DPDP Act 2023.',
      icon: <LockIcon size={24} color="#059669" />,
      link: '/privacy',
      badge: '100% Private',
      cta: 'Read Privacy Policy →'
    }
  ];

  const filteredTopics = helpTopics.filter(t =>
    t.title.toLowerCase().includes(search.toLowerCase()) ||
    t.description.toLowerCase().includes(search.toLowerCase()) ||
    t.badge.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f8fafc', color: '#0f172a', fontFamily: 'var(--font-family, system-ui, -apple-system, sans-serif)' }}>
      {/* ── TOP HEADER ── */}
      <header style={{ backgroundColor: '#ffffff', borderBottom: '1px solid #e2e8f0', position: 'sticky', top: 0, zIndex: 50 }}>
        <div style={{ maxWidth: '1240px', margin: '0 auto', padding: '16px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
          <Link href="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 36, height: 36, borderRadius: 8, background: 'linear-gradient(135deg, #059669 0%, #10b981 100%)', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '1.1rem' }}>
              ⬡
            </div>
            <div>
              <span style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a', letterSpacing: '-0.4px' }}>AgentLadders</span>
              <span style={{ fontSize: '10.5px', fontWeight: 700, color: '#059669', marginLeft: 8, padding: '2px 6px', backgroundColor: '#ecfdf5', borderRadius: 4, textTransform: 'uppercase' }}>
                Beginner Help Center
              </span>
            </div>
          </Link>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <Link href="/dashboard/tutorial" style={{ fontSize: 13, fontWeight: 600, color: '#059669', textDecoration: 'none', padding: '8px 12px' }}>
              Picture Playbook
            </Link>
            <Link href="/terms" style={{ fontSize: 13, fontWeight: 600, color: '#475569', textDecoration: 'none', padding: '8px 12px' }}>
              Terms
            </Link>
            <Link href="/privacy" style={{ fontSize: 13, fontWeight: 600, color: '#475569', textDecoration: 'none', padding: '8px 12px' }}>
              Privacy
            </Link>
            <Link
              href="/dashboard/support"
              style={{ fontSize: 13, fontWeight: 700, color: '#ffffff', textDecoration: 'none', padding: '8px 16px', borderRadius: 8, backgroundColor: '#059669' }}
            >
              Open Dashboard Support →
            </Link>
          </div>
        </div>
      </header>

      {/* ── HERO SEARCH SECTION ── */}
      <section style={{ background: 'linear-gradient(180deg, #0f172a 0%, #1e293b 100%)', color: '#ffffff', padding: '56px 24px 52px', textAlign: 'center' }}>
        <div style={{ maxWidth: '760px', margin: '0 auto' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 12px', backgroundColor: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.3)', borderRadius: 9999, fontSize: 12, fontWeight: 700, color: '#34d399', marginBottom: 16 }}>
            <HelpCircleIcon size={14} color="#34d399" /> Simple, Plain-English Learning Center
          </div>
          <h1 style={{ fontSize: 'clamp(1.9rem, 4vw, 2.75rem)', fontWeight: 800, letterSpacing: '-0.8px', marginBottom: 14 }}>
            Learn AgentLadders in 5 Minutes — Even If It’s Your First App
          </h1>
          <p style={{ fontSize: '1.02rem', color: '#cbd5e1', lineHeight: 1.6, marginBottom: 28 }}>
            No confusing tech words. Every button, color, screenshot, WhatsApp message, and legal contract explained simply for busy brokers.
          </p>

          <div style={{ position: 'relative', maxWidth: '560px', margin: '0 auto' }}>
            <input
              type="text"
              placeholder="Search help (e.g., WhatsApp, Today, Invoice, RERA, Contracts)..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ width: '100%', padding: '14px 20px 14px 46px', borderRadius: 12, border: '1.5px solid rgba(255, 255, 255, 0.2)', backgroundColor: 'rgba(15, 23, 42, 0.8)', color: '#ffffff', fontSize: 15, outline: 'none', boxSizing: 'border-box' }}
            />
            <div style={{ position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)', display: 'flex', alignItems: 'center' }}>
              <SearchIcon size={18} color="#94a3b8" />
            </div>
            {search && (
              <button
                onClick={() => setSearch('')}
                style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: 16 }}
              >
                &times;
              </button>
            )}
          </div>
        </div>
      </section>

      <main style={{ maxWidth: '1240px', margin: '0 auto', padding: '48px 24px 80px' }}>
        {/* ── 5-STEP BEGINNER JOURNEY ── */}
        <section style={{ marginBottom: 48 }}>
          <h2 style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0f172a', margin: '0 0 6px' }}>
            How One Property Deal Flows (5 Simple Steps)
          </h2>
          <p style={{ margin: '0 0 20px', color: '#64748b', fontSize: 14 }}>
            Follow this left-to-right path from the moment a client rings you to collecting your brokerage cheque.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14 }}>
            {BEGINNER_JOURNEY.map(item => (
              <div key={item.step} style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 14, padding: '18px 16px' }}>
                <div style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: item.color, color: '#ffffff', fontWeight: 800, fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 10 }}>
                  {item.step}
                </div>
                <div style={{ fontSize: 14.5, fontWeight: 800, color: '#0f172a', marginBottom: 6 }}>{item.title}</div>
                <div style={{ fontSize: 13, color: '#475569', lineHeight: 1.5 }}>{item.desc}</div>
              </div>
            ))}
          </div>
        </section>

        {/* ── BUTTON & COLOR CHEAT SHEET ── */}
        <section style={{ marginBottom: 48, backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 16, padding: '24px' }}>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: '#0f172a', margin: '0 0 6px' }}>
            Colors & Buttons Cheat Sheet
          </h2>
          <p style={{ margin: '0 0 18px', color: '#64748b', fontSize: 13.5 }}>
            Every color across AgentLadders means the exact same thing—so you always know before clicking.
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
            {COLOR_CHEATSHEET.map((c, idx) => (
              <div key={idx} style={{ backgroundColor: c.bg, border: `1px solid ${c.border}`, borderRadius: 12, padding: '14px' }}>
                <div style={{ fontSize: 13, fontWeight: 800, color: c.text, marginBottom: 5 }}>{c.badge}</div>
                <div style={{ fontSize: 12.5, color: '#334155', lineHeight: 1.45 }}>{c.meaning}</div>
              </div>
            ))}
          </div>
        </section>

        {/* ── FRESH LIVE SCREENSHOT PREVIEW ── */}
        <section style={{ marginBottom: 48 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
            <div>
              <h2 style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0f172a', margin: '0 0 4px' }}>
                Look Inside Real Screens Before You Start
              </h2>
              <p style={{ margin: 0, color: '#64748b', fontSize: 14 }}>
                See every live screen—or open the interactive Picture Playbook inside your dashboard to inspect clickable pins on every popup.
              </p>
            </div>
            <Link href="/dashboard/tutorial" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#059669', fontWeight: 700, fontSize: 13.5, textDecoration: 'none' }}>
              <span>Explore All 11 Visual Guides</span>
              <ArrowRightIcon size={15} color="#059669" />
            </Link>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 18 }}>
            {VISUAL_TOUR_CARDS.map((card, i) => (
              <div key={i} style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 14, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={card.image} alt={card.title} style={{ width: '100%', height: 170, objectFit: 'cover', objectPosition: 'top', borderBottom: '1px solid #e2e8f0' }} />
                <div style={{ padding: '16px' }}>
                  <div style={{ fontSize: 14.5, fontWeight: 800, color: '#0f172a', marginBottom: 5 }}>{card.title}</div>
                  <div style={{ fontSize: 13, color: '#475569', lineHeight: 1.45 }}>{card.caption}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── HELP TOPICS GRID ── */}
        <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h2 style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0f172a', margin: '0 0 4px 0' }}>
              Guides, Contracts &amp; Direct Support
            </h2>
            <p style={{ margin: 0, color: '#64748b', fontSize: 14 }}>
              Jump straight to the tool or template you need right now.
            </p>
          </div>
          {search && (
            <div style={{ fontSize: 13, color: '#64748b' }}>
              Showing results for &quot;<strong>{search}</strong>&quot; ({filteredTopics.length} found)
            </div>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 20 }}>
          {filteredTopics.map((topic, i) => (
            <div
              key={i}
              style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 14, padding: '24px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
                  <div style={{ width: 46, height: 46, borderRadius: 10, backgroundColor: '#ecfdf5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {topic.icon}
                  </div>
                  <span style={{ fontSize: 11, fontWeight: 700, color: '#059669', backgroundColor: '#ecfdf5', border: '1px solid #a7f3d0', padding: '3px 8px', borderRadius: 6 }}>
                    {topic.badge}
                  </span>
                </div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#0f172a', marginBottom: 8, lineHeight: 1.3 }}>{topic.title}</h3>
                <p style={{ fontSize: 13.5, color: '#475569', lineHeight: 1.6, marginBottom: 18 }}>{topic.description}</p>
              </div>
              <Link href={topic.link} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#059669', fontWeight: 700, fontSize: 13.5, textDecoration: 'none' }}>
                {topic.cta}
              </Link>
            </div>
          ))}
        </div>

        {/* ── DIRECT CONTACT CALLOUT ── */}
        <div style={{ marginTop: 48, backgroundColor: '#0f172a', borderRadius: 16, padding: '32px', color: '#ffffff', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 20 }}>
          <div>
            <h3 style={{ fontSize: '1.3rem', fontWeight: 800, margin: '0 0 8px 0' }}>Still Confused About Any Screen?</h3>
            <p style={{ margin: 0, color: '#cbd5e1', fontSize: 14, maxWidth: '620px', lineHeight: 1.55 }}>
              Open a Support Ticket inside your dashboard or launch our interactive Playbook &amp; Tutorial—we will guide your entire office step by step.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <Link href="/dashboard/tutorial" style={{ padding: '11px 18px', borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.2)', color: '#ffffff', fontWeight: 700, fontSize: 13.5, textDecoration: 'none' }}>
              Open Picture Playbook
            </Link>
            <Link href="/dashboard/support" style={{ padding: '11px 20px', borderRadius: 8, backgroundColor: '#059669', color: '#ffffff', fontWeight: 700, fontSize: 13.5, textDecoration: 'none' }}>
              Raise Support Ticket →
            </Link>
          </div>
        </div>
      </main>

      <footer style={{ backgroundColor: '#090d16', color: '#94a3b8', padding: '32px 24px', fontSize: 13 }}>
        <div style={{ maxWidth: '1240px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
          <div>© 2026 AgentLadders Technologies Pvt. Ltd. All rights reserved.</div>
          <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
            <Link href="/" style={{ color: '#cbd5e1', textDecoration: 'none' }}>Home</Link>
            <Link href="/terms" style={{ color: '#cbd5e1', textDecoration: 'none' }}>Terms of Service</Link>
            <Link href="/privacy" style={{ color: '#cbd5e1', textDecoration: 'none' }}>Privacy Policy</Link>
            <Link href="/dashboard/support" style={{ color: '#34d399', textDecoration: 'underline' }}>Help &amp; Support</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
