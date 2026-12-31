'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import {
  XIcon,
  ChevronRightIcon,
  CompassIcon,
  HomeIcon,
  UsersIcon,
  BuildingIcon,
  MapPinIcon,
  BriefcaseIcon,
  FileTextIcon,
  ReceiptIcon,
  CheckSquareIcon,
  BarChartIcon,
  TrendingUpIcon,
  MessageCircleIcon,
  SettingsIcon,
  SparklesIcon,
  ArrowRightIcon,
  BookOpenIcon
} from '@/components/icons/NavIcons';

interface QuickGuideItem {
  id: string;
  name: string;
  path: string;
  icon: React.ComponentType<{ size?: number; color?: string; style?: React.CSSProperties }>;
  accentColor: string;
  badge: string;
  tagline: string;
  threeSteps: string[];
  keyActionName: string;
}

const PAGE_GUIDES: QuickGuideItem[] = [
  {
    id: 'today',
    name: 'Today (Home Screen)',
    path: '/dashboard',
    icon: HomeIcon,
    accentColor: '#059669',
    badge: 'START HERE EVERY MORNING',
    tagline: 'Your simple morning checklist: calls to make, visits today, and flats ready to share.',
    threeSteps: [
      'Click the top-right shortcuts (+ Add Inquiry, Add Property, Book Site Visit) whenever a new call comes in.',
      'Check "Today’s Work Queue", clear red Overdue items first, or type a quick note in + Add Task.',
      'Click "Share" under Ready Inventory to send any flat link cleanly on WhatsApp.'
    ],
    keyActionName: 'Start Morning Work Queue'
  },
  {
    id: 'leads',
    name: 'Inquiries (Buyers & Tenants)',
    path: '/dashboard/leads',
    icon: UsersIcon,
    accentColor: '#2563eb',
    badge: 'DUPLICATE PHONE GUARD',
    tagline: 'Save client needs, avoid duplicate mobile entries, and pitch matched flats on WhatsApp.',
    threeSteps: [
      'Click green "+ Add Inquiry"—we warn you automatically if that 10-digit number is already saved.',
      'Click the green WhatsApp icon on any buyer row to tick Best Match flats.',
      'Keep "Share with Client" OR switch to "Share with Anyone" to message any phone number.'
    ],
    keyActionName: 'Save Lead & Send Matched Flats'
  },
  {
    id: 'properties',
    name: 'Properties (Private & Public)',
    path: '/dashboard/properties',
    icon: BuildingIcon,
    accentColor: '#059669',
    badge: 'OWNER INFO HIDDEN',
    tagline: 'Save Floor, Google Maps link, Rental Deposit & Lease Expiry, plus Private Key Holder notes.',
    threeSteps: [
      'Click "+ Add Property", pick For Sale or For Rent (Rent shows Security Deposit & Lease Expiry automatically!).',
      'Put Watchman / Key Holder phone and owner notes inside the orange Private box (never shared with buyers).',
      'Click "Share" or Copy Link to send a clean `/p/...` client page with Google Maps link.'
    ],
    keyActionName: 'Add Property & Share /p/ Link'
  },
  {
    id: 'site-visits',
    name: 'Site Visits (Today, Upcoming, Past)',
    path: '/dashboard/site-visits',
    icon: MapPinIcon,
    accentColor: '#ea580c',
    badge: '3-TAB SCHEDULE',
    tagline: 'Track Today, Upcoming & Past visits, switch to Calendar View, and Convert to Deal in 1 click.',
    threeSteps: [
      'Use the 3 clean schedule pills: Today (today’s tours), Upcoming (future), and Past (earlier).',
      'Click green "Share / WhatsApp" on any visit card to send date, time & stops to the client.',
      'When a buyer makes an offer, click blue "Convert to Deal" to jump straight to Deals pre-filled!'
    ],
    keyActionName: 'Book Tour & Convert to Deal'
  },
  {
    id: 'deals',
    name: 'Deals (Offer to Commission)',
    path: '/dashboard/deals',
    icon: BriefcaseIcon,
    accentColor: '#b45309',
    badge: 'AUTO-LOCK & INVOICE',
    tagline: 'Track Deal Value, Commission %, Co-Broker 50:50 Splits & raise a GST invoice in 1 click.',
    threeSteps: [
      'Click "+ Create Deal" (or come from Site Visits) and add Commission % + Expected Close Date.',
      'Add Co-Broker Name & Split % if sharing commission with another agency.',
      'Moving a deal to Token Paid or Closed Won locks the property status—click "Invoice" to bill immediately!'
    ],
    keyActionName: 'Track Deal & Click Invoice'
  },
  {
    id: 'documents',
    name: 'Documents (Safe File Vault)',
    path: '/dashboard/documents',
    icon: FileTextIcon,
    accentColor: '#059669',
    badge: 'IN-APP VIEWER & SHARE',
    tagline: 'Upload PDFs or images (up to 5 MB), preview inside the app, and share safely on top.',
    threeSteps: [
      'Click "+ Upload Document" to store Agreements, RERA Certificates, Society NOCs, or KYC.',
      'Click "Preview" to read the PDF or zoom/rotate images right inside the app.',
      'Click blue "Share" at the bottom of Preview—Share & Distribute opens right on top with Client or Anyone modes!'
    ],
    keyActionName: 'Preview & Share Document'
  },
  {
    id: 'invoices',
    name: 'Invoices (Brokerage Bills)',
    path: '/dashboard/invoices',
    icon: ReceiptIcon,
    accentColor: '#059669',
    badge: 'SAC 997221 & GST',
    tagline: 'Auto-filled from Deals, computes 18% GST or Non-GST, and exports clean A4 PDF.',
    threeSteps: [
      'Click "+ Generate Invoice" (or click Invoice on any Deal card to pre-fill automatically!).',
      'Pick None or 18% GST (CGST+SGST / IGST) and Due Date.',
      'Click Printer to download/print PDF, or Share on WhatsApp to remind clients.'
    ],
    keyActionName: 'Generate & Print Bill'
  },
  {
    id: 'tasks',
    name: 'Tasks (Quick Reminders)',
    path: '/dashboard/tasks',
    icon: CheckSquareIcon,
    accentColor: '#2563eb',
    badge: 'TODAY / TOMORROW',
    tagline: 'Schedule follow-ups with 1-tap date pills and WhatsApp buyers straight from the card.',
    threeSteps: [
      'Click "+ New Task" and tap Today, Tomorrow, In 3 Days, or Next Week instead of typing dates.',
      'Add the 10-digit client mobile so you can Call or WhatsApp directly from the task.',
      'Clear red Overdue items first so zero buyers slip away.'
    ],
    keyActionName: 'Add Quick Follow-Up Task'
  },
  {
    id: 'support',
    name: 'Help & Support',
    path: '/dashboard/support',
    icon: MessageCircleIcon,
    accentColor: '#2563eb',
    badge: 'FAQS, FORMS & TICKETS',
    tagline: 'Plain-English answers, 6 printable Indian brokerage contracts, Terms/Privacy & Support Tickets.',
    threeSteps: [
      'Read beginner FAQs under "FAQs & Guides" or visit /help anytime.',
      'Copy or print Leave & License, 1–2% Mandate, or 50:50 Co-Broker MoU drafts in Tab 2.',
      'Click "+ New Support Ticket" anytime you need personal help from Support HQ.'
    ],
    keyActionName: 'Browse FAQs & Contracts'
  },
  {
    id: 'settings',
    name: 'Settings (Logo, GST & 2FA)',
    path: '/dashboard/settings',
    icon: SettingsIcon,
    accentColor: '#7c3aed',
    badge: 'OFFICE SETUP',
    tagline: 'Set Agency Name, Logo, Brand Colors, Bank IFSC, Invite Team & Google Authenticator 2FA.',
    threeSteps: [
      'Add your Agency Name, Official WhatsApp phone, and Logo under Agency Profile.',
      'Save your GSTIN, PAN, and Bank RTGS details once under Invoice Settings.',
      'Invite staff under Users & Roles and enable Google Authenticator 2FA under Profile & Security.'
    ],
    keyActionName: 'Complete Agency Setup'
  }
];

export function OnScreenTutorial() {
  const router = useRouter();
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [selectedGuideId, setSelectedGuideId] = useState<string>('today');

  // Detect current page and set initial guide
  useEffect(() => {
    const currentGuide = PAGE_GUIDES.find(g => pathname === g.path || (g.path !== '/dashboard' && pathname.startsWith(g.path)));
    if (currentGuide) {
      setSelectedGuideId(currentGuide.id);
    }
  }, [pathname]);

  // Listen to open-on-screen-tutorial event from anywhere in the app
  useEffect(() => {
    const handleOpenEvent = (e?: any) => {
      if (e?.detail?.moduleId) {
        setSelectedGuideId(e.detail.moduleId);
      }
      setIsOpen(true);
    };

    window.addEventListener('open-on-screen-tutorial', handleOpenEvent);
    return () => window.removeEventListener('open-on-screen-tutorial', handleOpenEvent);
  }, []);

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const activeGuide = PAGE_GUIDES.find(g => g.id === selectedGuideId) || PAGE_GUIDES[0];
  const GuideIcon = activeGuide.icon;

  if (!isOpen) return null;

  return (
    <div
      onClick={() => setIsOpen(false)}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
        backgroundColor: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(5px)',
        animation: 'fadeIn 0.2s ease-out'
      }}
    >
      {/* Interactive Screen Guide Modal */}
      <div
        onClick={e => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 500,
          backgroundColor: '#ffffff',
          borderRadius: 22,
          boxShadow: '0 25px 60px -10px rgba(15, 23, 42, 0.4), 0 0 0 1px rgba(226, 232, 240, 0.9)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          animation: 'slideUp 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
          border: '1px solid #e2e8f0'
        }}
      >
          {/* Top Header */}
          <div style={{
            backgroundColor: '#0f172a',
            color: '#ffffff',
            padding: '16px 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid rgba(255,255,255,0.08)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{
                width: 32,
                height: 32,
                borderRadius: 8,
                backgroundColor: 'rgba(255,255,255,0.12)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#34d399'
              }}>
                <GuideIcon size={18} color="#34d399" />
              </div>
              <div>
                <div style={{ fontSize: 14.5, fontWeight: 800, color: '#ffffff' }}>
                  {activeGuide.name}
                </div>
                <div style={{ fontSize: 11, color: '#94a3b8', fontWeight: 500 }}>
                  Active Module Quick Guide
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Link
                href="/dashboard/tutorial"
                onClick={() => setIsOpen(false)}
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  color: '#34d399',
                  textDecoration: 'none',
                  padding: '4px 8px',
                  borderRadius: 6,
                  backgroundColor: 'rgba(52, 211, 153, 0.12)'
                }}
              >
                Full Playbook 📖
              </Link>

              <button
                onClick={() => setIsOpen(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#94a3b8',
                  cursor: 'pointer',
                  padding: '4px 6px',
                  borderRadius: 6,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <XIcon size={18} color="#94a3b8" />
              </button>
            </div>
          </div>

          {/* Module Switcher Strip */}
          <div style={{
            display: 'flex',
            gap: 6,
            padding: '10px 14px',
            backgroundColor: '#f8fafc',
            borderBottom: '1px solid #e2e8f0',
            overflowX: 'auto',
            whiteSpace: 'nowrap'
          }}>
            {PAGE_GUIDES.map(g => {
              const isSel = g.id === activeGuide.id;
              return (
                <button
                  key={g.id}
                  onClick={() => setSelectedGuideId(g.id)}
                  style={{
                    padding: '4px 10px',
                    borderRadius: 14,
                    fontSize: 11.5,
                    fontWeight: isSel ? 700 : 500,
                    cursor: 'pointer',
                    border: 'none',
                    backgroundColor: isSel ? '#0f172a' : '#ffffff',
                    color: isSel ? '#ffffff' : '#64748b',
                    boxShadow: isSel ? '0 2px 6px rgba(0,0,0,0.15)' : 'none',
                    transition: 'all 0.15s ease'
                  }}
                >
                  {g.name}
                </button>
              );
            })}
          </div>

          {/* Guide Body */}
          <div style={{ padding: '20px 22px', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ fontSize: 13.5, color: '#334155', lineHeight: 1.4, fontWeight: 500 }}>
              {activeGuide.tagline}
            </div>

            {/* 3 Action Steps */}
            <div style={{
              backgroundColor: '#f8fafc',
              borderRadius: 14,
              padding: '14px 16px',
              border: '1px solid #e2e8f0'
            }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: 10, letterSpacing: '0.04em' }}>
                ⚡ 3 Key Actions for This Screen:
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {activeGuide.threeSteps.map((step, idx) => (
                  <div key={idx} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                    <div style={{
                      width: 20,
                      height: 20,
                      borderRadius: '50%',
                      backgroundColor: 'var(--primary-light, #ecfdf5)',
                      color: 'var(--primary, #059669)',
                      fontSize: 11,
                      fontWeight: 800,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      marginTop: 1
                    }}>
                      {idx + 1}
                    </div>
                    <div style={{ fontSize: 12.5, color: '#1e293b', lineHeight: 1.4 }}>
                      {step}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Direct Jump to In-Depth Tutorial */}
            <Link
              href="/dashboard/tutorial"
              onClick={() => setIsOpen(false)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                padding: '12px 18px',
                borderRadius: 12,
                backgroundColor: 'var(--primary, #059669)',
                color: '#ffffff',
                fontSize: 13.5,
                fontWeight: 700,
                textDecoration: 'none',
                boxShadow: '0 4px 14px rgba(var(--primary-rgb, 5, 150, 105), 0.3)',
                transition: 'all 0.15s ease'
              }}
            >
              <BookOpenIcon size={16} color="#ffffff" />
              <span>Open In-Depth Visual Page Tutorial 📖</span>
            </Link>

            {/* Navigate directly to page if not already there */}
            {pathname !== activeGuide.path && (
              <Link
                href={activeGuide.path}
                onClick={() => setIsOpen(false)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  padding: '9px 14px',
                  borderRadius: 10,
                  backgroundColor: '#f1f5f9',
                  color: '#334155',
                  fontSize: 12.5,
                  fontWeight: 600,
                  textDecoration: 'none'
                }}
              >
                <span>Navigate to {activeGuide.name} Screen ↗</span>
              </Link>
            )}
          </div>
        </div>
      </div>
  );
}
