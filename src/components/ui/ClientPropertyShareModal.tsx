'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { formatINR } from '@/lib/formatters';
import {
  generateMultiPropertyPortfolioWhatsApp,
  openWhatsAppDirect,
} from '@/lib/whatsapp-engine';
import {
  extract10DigitPhone,
  isValid10DigitPhone,
  format10DigitDisplay,
  formatForWhatsApp,
  isValidEmail,
} from '@/lib/phone-validation';
import { PhoneInput } from '@/components/ui/PhoneInput';
import {
  WhatsAppIcon,
  BuildingIcon,
  MapPinIcon,
  SearchIcon,
  CheckIcon,
  CopyIcon,
  MailIcon,
  XIcon,
  SpinnerIcon,
  SparklesIcon,
  ChevronDownIcon,
} from '@/components/icons/NavIcons';

export interface ShareablePropertyItem {
  id: string;
  title: string;
  locality?: string;
  city?: string;
  location?: string;
  bhk?: string;
  bedrooms?: number | string;
  price?: number;
  purpose?: string;
  listingType?: string;
  status?: string;
  carpetAreaSqFt?: number | string;
  areaSqFt?: number | string;
  furnishing?: string;
  vastuFacing?: string;
  parking?: string | number;
  possessionStatus?: string;
  reraId?: string;
  publicToken?: string;
  images?: string[];
  image?: string;
  media?: Array<{ id?: string; url?: string; isCover?: boolean }>;
  [key: string]: any;
}

export interface ClientPropertyShareRecipient {
  kind: 'lead' | 'client';
  id: string;
  name: string;
  phone?: string;
  email?: string;
  purpose?: string;
  bhkNeeded?: string | string[];
  budgetMax?: number | string;
  budgetText?: string;
  location?: string | string[];
  linkedProperties: string[];
}

function toText(val: unknown): string {
  if (typeof val === 'string') return val.trim();
  if (Array.isArray(val)) return val.map(v => toText(v)).filter(Boolean).join(', ');
  if (typeof val === 'number' && !Number.isNaN(val)) return String(val);
  return '';
}

interface ClientPropertyShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  recipient: ClientPropertyShareRecipient | null;
  availableProperties: ShareablePropertyItem[];
  onLinkedUpdate?: (updatedProperties: string[], updatedPhone?: string) => void;
  onShareSuccess?: (notice: string) => void;
}

function parseBudgetToNumber(raw?: number | string): number | null {
  if (typeof raw === 'number' && !Number.isNaN(raw) && raw > 0) return raw;
  if (!raw || typeof raw !== 'string') return null;
  const s = raw.toLowerCase().replace(/,/g, '').trim();
  const numMatch = s.match(/(\d+(\.\d+)?)/);
  if (!numMatch) return null;
  const n = parseFloat(numMatch[1]);
  if (Number.isNaN(n) || n <= 0) return null;
  if (s.includes('cr')) return n * 10000000;
  if (s.includes('lakh') || /\d\s*l\b/.test(s)) return n * 100000;
  if (/\d\s*k\b/.test(s)) return n * 1000;
  return n;
}

function getPropertyThumb(prop: ShareablePropertyItem): string | null {
  if (prop.image && typeof prop.image === 'string' && prop.image.trim()) {
    return prop.image.trim();
  }
  if (Array.isArray(prop.images) && prop.images.length > 0 && prop.images[0]) {
    return prop.images[0];
  }
  if (Array.isArray(prop.media) && prop.media.length > 0) {
    const cover = prop.media.find(m => m.isCover && m.url) || prop.media.find(m => m.url);
    if (cover?.url) return cover.url;
  }
  return null;
}

export function ClientPropertyShareModal({
  isOpen,
  onClose,
  recipient,
  availableProperties,
  onLinkedUpdate,
  onShareSuccess,
}: ClientPropertyShareModalProps) {
  const [shareMode, setShareMode] = useState<'savedClient' | 'anyone'>('savedClient');
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'match' | 'linked'>('all');
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [phoneInput, setPhoneInput] = useState('');
  const [editingPhone, setEditingPhone] = useState(false);
  const [customPhone, setCustomPhone] = useState('');
  const [customCountryCode, setCustomCountryCode] = useState('+91');
  const [customEmail, setCustomEmail] = useState('');
  const [showMessageEditor, setShowMessageEditor] = useState(false);
  const [customMessage, setCustomMessage] = useState('');
  const [isMessageCustomized, setIsMessageCustomized] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Resolve existing linked property items by id or title
  const existingLinkedRefs = useMemo(() => {
    if (!recipient) return [];
    const list = Array.isArray(recipient.linkedProperties) ? recipient.linkedProperties : [];
    return Array.from(new Set(list.map(v => toText(v)).filter(Boolean)));
  }, [recipient]);

  const isPropertyLinked = useMemo(() => {
    const refLowers = new Set(existingLinkedRefs.map(r => r.toLowerCase()));
    return (prop: ShareablePropertyItem) =>
      refLowers.has(toText(prop.id).toLowerCase()) || refLowers.has(toText(prop.title).toLowerCase());
  }, [existingLinkedRefs]);

  // Helper: check if property matches recipient requirement
  const isBestMatch = useMemo(() => {
    if (!recipient) return () => false;
    const targetPurpose = toText(recipient.purpose).toLowerCase();
    const wantRent = targetPurpose.includes('rent') || targetPurpose.includes('lease');
    const wantBuy = targetPurpose.includes('buy') || targetPurpose.includes('sale');
    const bhkTarget = toText(recipient.bhkNeeded).toLowerCase().replace(/\s+/g, '');
    const locTarget = toText(recipient.location).toLowerCase();
    const budgetNum = parseBudgetToNumber(recipient.budgetMax) || parseBudgetToNumber(recipient.budgetText);

    return (prop: ShareablePropertyItem): boolean => {
      const propPurpose = `${toText(prop.purpose)} ${toText(prop.listingType)}`.toLowerCase();
      const propIsRent = propPurpose.includes('rent') || propPurpose.includes('lease');
      if (wantRent && !propIsRent) return false;
      if (wantBuy && propIsRent) return false;

      let hits = 0;
      const propBhk = toText(prop.bhk);
      if (bhkTarget && propBhk) {
        const pb = propBhk.toLowerCase().replace(/\s+/g, '');
        if (pb === bhkTarget || pb.includes(bhkTarget)) hits++;
      }
      if (locTarget) {
        const locHay = `${toText(prop.locality)} ${toText(prop.city)} ${toText(prop.location)}`.toLowerCase();
        if (locHay && (locTarget.includes(locHay.trim()) || locHay.split(/[\s,]+/).some(w => w.length > 3 && locTarget.includes(w)))) {
          hits++;
        }
      }
      if (budgetNum && prop.price && Number(prop.price) > 0) {
        if (Number(prop.price) <= budgetNum * 1.15) hits++;
      }
      return hits > 0;
    };
  }, [recipient]);

  // Partition properties into Linked vs Available Inventory
  const { linkedProps, otherAvailableProps, matchCount } = useMemo(() => {
    const linked: ShareablePropertyItem[] = [];
    const available: ShareablePropertyItem[] = [];

    for (const p of availableProperties) {
      if (isPropertyLinked(p)) {
        linked.push(p);
      } else {
        const statusLower = toText(p.status || 'Available').toLowerCase();
        if (statusLower === 'available' || statusLower === 'under offer' || statusLower === 'upcoming') {
          available.push(p);
        }
      }
    }

    // Sort other available properties so Best Match appears first, then Available status first
    available.sort((a, b) => {
      const am = isBestMatch(a) ? 1 : 0;
      const bm = isBestMatch(b) ? 1 : 0;
      if (am !== bm) return bm - am;
      const aa = toText(a.status).toLowerCase() === 'available' ? 1 : 0;
      const ba = toText(b.status).toLowerCase() === 'available' ? 1 : 0;
      if (aa !== ba) return ba - aa;
      return toText(a.title).localeCompare(toText(b.title));
    });

    const matches = available.filter(isBestMatch).length + linked.filter(isBestMatch).length;
    return { linkedProps: linked, otherAvailableProps: available, matchCount: matches };
  }, [availableProperties, isPropertyLinked, isBestMatch]);

  // Reset modal state on open/recipient change
  useEffect(() => {
    if (!isOpen || !recipient) return;
    setShareMode('savedClient');
    setSearch('');
    setFilterMode('all');
    setPhoneInput(recipient.phone || '');
    setEditingPhone(!isValid10DigitPhone(recipient.phone || ''));
    setCustomPhone('');
    setCustomCountryCode('+91');
    setCustomEmail('');
    setShowMessageEditor(false);
    setIsMessageCustomized(false);
    setCopied(false);
    setErrorMsg('');

    // Pre-tick all currently linked properties
    const preChecked = availableProperties
      .filter(p => isPropertyLinked(p))
      .map(p => p.id);
    setCheckedIds(preChecked);
  }, [isOpen, recipient?.id, recipient?.phone, availableProperties, isPropertyLinked]);

  // Keyboard Escape handler
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const checkedProperties = useMemo(() => {
    const idSet = new Set(checkedIds);
    return availableProperties.filter(p => idSet.has(p.id));
  }, [availableProperties, checkedIds]);

  const newlySelectedToLink = useMemo(() => {
    return checkedProperties.filter(p => !isPropertyLinked(p));
  }, [checkedProperties, isPropertyLinked]);

  const generatedMessage = useMemo(() => {
    if (!recipient) return '';
    return generateMultiPropertyPortfolioWhatsApp({
      recipientName: recipient.name,
      properties: checkedProperties as any,
    });
  }, [recipient, checkedProperties]);

  const activeMessage = isMessageCustomized ? customMessage : generatedMessage;

  if (!isOpen || !recipient) return null;

  const recipientDisplayName = toText(recipient.name) || 'Client';
  const firstName = recipientDisplayName.split(/\s+/)[0] || 'Client';
  const isPhoneValid = isValid10DigitPhone(phoneInput);
  const phoneDigits = extract10DigitPhone(phoneInput);
  const customPhoneDigits = extract10DigitPhone(customPhone);
  const isCustomPhoneValid = customPhoneDigits.length === 10;
  const activeEmail = shareMode === 'anyone' ? customEmail.trim() : toText(recipient.email);
  const hasValidEmail = isValidEmail(activeEmail);

  const toggleProperty = (propId: string) => {
    setErrorMsg('');
    setCheckedIds(prev =>
      prev.includes(propId) ? prev.filter(id => id !== propId) : [...prev, propId]
    );
  };

  const applySearchAndFilter = (list: ShareablePropertyItem[]) => {
    const q = search.trim().toLowerCase();
    return list.filter(p => {
      if (filterMode === 'match' && !isBestMatch(p)) return false;
      if (filterMode === 'linked' && !isPropertyLinked(p)) return false;
      if (!q) return true;
      return (
        toText(p.title).toLowerCase().includes(q) ||
        toText(p.locality).toLowerCase().includes(q) ||
        toText(p.city).toLowerCase().includes(q) ||
        toText(p.location).toLowerCase().includes(q) ||
        toText(p.bhk).toLowerCase().includes(q)
      );
    });
  };

  const visibleLinked = applySearchAndFilter(linkedProps);
  const visibleAvailable = applySearchAndFilter(otherAvailableProps);

  // Persist newly selected properties to this Inquiry or Client + log share history
  const persistLinksAndShare = async (channel: string, skipLinkSave = false) => {
    const newTitles = newlySelectedToLink.map(p => p.title);
    const mergedProps = Array.from(new Set([...existingLinkedRefs, ...newTitles]));
    const phoneChanged = !skipLinkSave && isPhoneValid && phoneInput.trim() !== (recipient.phone || '').trim();

    if (!skipLinkSave && (newTitles.length > 0 || phoneChanged)) {
      const endpoint = recipient.kind === 'lead' ? '/api/leads' : '/api/clients';
      const payload: Record<string, unknown> = {
        id: recipient.id,
        properties: mergedProps,
        inquiredProperty: mergedProps[0] || '',
      };
      if (phoneChanged) {
        payload.phone = phoneInput.trim();
      }

      const res = await fetch(endpoint, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Could not save selected properties.');
      }
      onLinkedUpdate?.(mergedProps, phoneChanged ? phoneInput.trim() : undefined);
    }

    if (checkedProperties.length > 0 || recipient.kind === 'lead') {
      await fetch('/api/properties/share', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          propertyIds: checkedProperties.map(p => p.id),
          leadId: recipient.kind === 'lead' ? recipient.id : undefined,
          clientName: shareMode === 'anyone' ? 'External / Anyone' : recipient.name,
          channel,
        }),
      }).catch(() => {});
    }
  };

  const handleSendWhatsApp = async () => {
    if (shareMode === 'savedClient') {
      if (!isPhoneValid) {
        setEditingPhone(true);
        setErrorMsg('Please enter a valid 10-digit WhatsApp mobile number first.');
        return;
      }
      setSaving(true);
      setErrorMsg('');
      try {
        await persistLinksAndShare('WhatsApp', false);
        openWhatsAppDirect(phoneInput, activeMessage);
        const linkedNote =
          newlySelectedToLink.length > 0
            ? ` (${newlySelectedToLink.length} new ${newlySelectedToLink.length === 1 ? 'property' : 'properties'} linked)`
            : '';
        onShareSuccess?.(
          checkedProperties.length > 0
            ? `Opening WhatsApp with ${checkedProperties.length} ${checkedProperties.length === 1 ? 'property' : 'properties'} for ${firstName}${linkedNote}!`
            : `Opening WhatsApp greeting for ${firstName}!`
        );
        onClose();
      } catch (err: unknown) {
        setErrorMsg(err instanceof Error ? err.message : 'Something went wrong while saving.');
      } finally {
        setSaving(false);
      }
      return;
    }

    // Share with Anyone mode
    if (customPhoneDigits.length > 0 && !isCustomPhoneValid) {
      setErrorMsg('Please enter all 10 digits, or clear the number to pick any chat in WhatsApp.');
      return;
    }
    setSaving(true);
    setErrorMsg('');
    try {
      const targetWa = isCustomPhoneValid ? formatForWhatsApp(customPhone, customCountryCode) : '';
      await persistLinksAndShare(
        targetWa ? `WhatsApp to +${targetWa}` : 'WhatsApp Contact Picker',
        true
      );
      if (targetWa) {
        openWhatsAppDirect(targetWa, activeMessage);
      } else {
        openWhatsAppDirect('', activeMessage);
      }
      onShareSuccess?.(
        targetWa
          ? `Opening WhatsApp to message +${targetWa}!`
          : 'Opening WhatsApp so you can pick any contact or group!'
      );
      onClose();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Something went wrong while opening WhatsApp.');
    } finally {
      setSaving(false);
    }
  };

  const handleCopyMessage = async () => {
    setSaving(true);
    setErrorMsg('');
    try {
      await persistLinksAndShare('WhatsApp Clipboard', shareMode === 'anyone');
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(activeMessage);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
      const linkedNote =
        shareMode === 'savedClient' && newlySelectedToLink.length > 0
          ? ` & linked ${newlySelectedToLink.length} new`
          : '';
      onShareSuccess?.(
        shareMode === 'anyone'
          ? 'Copied property message to clipboard!'
          : `Copied message${linkedNote} for ${firstName}!`
      );
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not copy message.');
    } finally {
      setSaving(false);
    }
  };

  const handleSendEmail = async () => {
    if (!hasValidEmail || !activeEmail) return;
    setSaving(true);
    setErrorMsg('');
    try {
      await persistLinksAndShare('Email', shareMode === 'anyone');
      const subject =
        checkedProperties.length > 0
          ? `Matching Properties for You (${checkedProperties.length})`
          : `Following up on Your Property Search`;
      const mailtoUrl = `mailto:${encodeURIComponent(activeEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(activeMessage)}`;
      const a = document.createElement('a');
      a.href = mailtoUrl;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      onShareSuccess?.(`Opening email for ${shareMode === 'anyone' ? activeEmail : firstName}!`);
      onClose();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not prepare email.');
    } finally {
      setSaving(false);
    }
  };

  const renderPropertyRow = (prop: ShareablePropertyItem, linked: boolean) => {
    const isChecked = checkedIds.includes(prop.id);
    const matched = isBestMatch(prop);
    const thumb = getPropertyThumb(prop);
    const purposeStr = toText(prop.purpose) || toText(prop.listingType) || 'For Sale';
    const isRent = purposeStr.toLowerCase().includes('rent');
    const loc = toText(prop.locality)
      ? `${toText(prop.locality)}${toText(prop.city) ? `, ${toText(prop.city)}` : ''}`
      : (toText(prop.location) || 'Prime Location');

    return (
      <div
        key={prop.id}
        role="checkbox"
        aria-checked={isChecked}
        onClick={() => toggleProperty(prop.id)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '10px 12px',
          borderRadius: 10,
          border: isChecked ? '1.5px solid #059669' : '1px solid #e2e8f0',
          backgroundColor: isChecked ? '#f0fdf4' : '#ffffff',
          cursor: 'pointer',
          transition: 'all 0.14s ease',
        }}
      >
        {/* Big Clear Checkbox */}
        <div
          style={{
            width: 22,
            height: 22,
            borderRadius: 6,
            border: isChecked ? '2px solid #059669' : '2px solid #cbd5e1',
            backgroundColor: isChecked ? '#059669' : '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            transition: 'all 0.14s ease',
          }}
        >
          {isChecked && <CheckIcon size={13} color="#ffffff" strokeWidth={3} />}
        </div>

        {/* Thumbnail */}
        <div
          style={{
            width: 44,
            height: 44,
            borderRadius: 8,
            backgroundColor: '#f1f5f9',
            border: '1px solid #e2e8f0',
            overflow: 'hidden',
            flexShrink: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {thumb ? (
            <img src={thumb} alt={prop.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            <BuildingIcon size={18} color="#64748b" />
          )}
        </div>

        {/* Details */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span
              style={{
                fontSize: 13.5,
                fontWeight: 700,
                color: '#0f172a',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                maxWidth: '100%',
              }}
            >
              {prop.title}
            </span>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              flexWrap: 'wrap',
              marginTop: 3,
              fontSize: 11.5,
              color: '#64748b',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
              <MapPinIcon size={11} color="#94a3b8" />
              {loc}
            </span>
            {prop.bhk && (
              <>
                <span>•</span>
                <span style={{ fontWeight: 600, color: '#334155' }}>{prop.bhk}</span>
              </>
            )}
            <span>•</span>
            <span
              style={{
                fontSize: 10.5,
                fontWeight: 700,
                padding: '1px 5px',
                borderRadius: 4,
                backgroundColor: isRent ? '#f3e8ff' : '#f1f5f9',
                color: isRent ? '#7e22ce' : '#475569',
              }}
            >
              {isRent ? 'Rent' : 'Sale'}
            </span>
          </div>
        </div>

        {/* Price + Right Helper Pill */}
        <div style={{ textAlign: 'right', flexShrink: 0 }}>
          <div style={{ fontSize: 13.5, fontWeight: 800, color: '#059669' }}>
            {prop.price ? formatINR(Number(prop.price)) : 'TBA'}
          </div>
          <div style={{ marginTop: 3, display: 'flex', justifyContent: 'flex-end', gap: 4 }}>
            {linked ? (
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  padding: '2px 6px',
                  borderRadius: 99,
                  backgroundColor: isChecked ? '#dcfce7' : '#f1f5f9',
                  color: isChecked ? '#15803d' : '#64748b',
                }}
              >
                {isChecked ? 'Linked ✓' : 'Skip today'}
              </span>
            ) : isChecked ? (
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  padding: '2px 6px',
                  borderRadius: 99,
                  backgroundColor: '#d1fae5',
                  color: '#065f46',
                }}
              >
                + Will Link
              </span>
            ) : matched ? (
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  padding: '2px 6px',
                  borderRadius: 99,
                  backgroundColor: '#ecfdf5',
                  color: '#047857',
                  border: '1px solid #a7f3d0',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 3,
                }}
              >
                <SparklesIcon size={10} color="#047857" /> Match
              </span>
            ) : null}
          </div>
        </div>
      </div>
    );
  };

  const reqSummary = [
    toText(recipient.purpose),
    toText(recipient.bhkNeeded),
    toText(recipient.location),
    recipient.budgetMax ? formatINR(Number(recipient.budgetMax)) : toText(recipient.budgetText),
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div onClick={onClose} className="share-modal-overlay" style={{ zIndex: 10010 }}>
      <div
        onClick={e => e.stopPropagation()}
        className="share-modal-dialog animate-enter"
        style={{ maxWidth: 'min(640px, calc(100vw - 20px))' }}
      >
        {/* Header */}
        <div
          style={{
            padding: '15px 20px',
            borderBottom: '1px solid #e2e8f0',
            backgroundColor: '#f8fafc',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 11, minWidth: 0 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 10,
                backgroundColor: '#dcfce7',
                border: '1px solid #bbf7d0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <WhatsAppIcon size={19} color="#16a34a" />
            </div>
            <div style={{ minWidth: 0 }}>
              <h3
                style={{
                  margin: 0,
                  fontSize: 16,
                  fontWeight: 800,
                  color: '#0f172a',
                  letterSpacing: '-0.3px',
                }}
              >
                Send Properties to {firstName}
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: 12, color: '#64748b' }}>
                Tick properties to send on WhatsApp. New picks save to {firstName}&apos;s list automatically.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              border: '1px solid #e2e8f0',
              backgroundColor: '#ffffff',
              color: '#64748b',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            <XIcon size={16} color="#64748b" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div style={{ padding: '14px 20px', overflowY: 'auto', flex: '1 1 auto', minHeight: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {/* Segmented Share Mode Tabs (Matches Site Visits ShareModal) */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 6,
              backgroundColor: '#f1f5f9',
              padding: 4,
              borderRadius: 10,
              flexShrink: 0,
            }}
          >
            <button
              type="button"
              onClick={() => {
                setShareMode('savedClient');
                setErrorMsg('');
              }}
              style={{
                padding: '8px 10px',
                borderRadius: 8,
                border: 'none',
                backgroundColor: shareMode === 'savedClient' ? '#ffffff' : 'transparent',
                color: shareMode === 'savedClient' ? '#0f172a' : '#64748b',
                fontWeight: shareMode === 'savedClient' ? 800 : 600,
                fontSize: 12.5,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                boxShadow: shareMode === 'savedClient' ? '0 2px 6px rgba(0,0,0,0.08)' : 'none',
                transition: 'all 0.15s ease',
              }}
            >
              <span>👤</span>
              <span>Share with {firstName}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setShareMode('anyone');
                setErrorMsg('');
              }}
              style={{
                padding: '8px 10px',
                borderRadius: 8,
                border: 'none',
                backgroundColor: shareMode === 'anyone' ? '#ffffff' : 'transparent',
                color: shareMode === 'anyone' ? '#0f172a' : '#64748b',
                fontWeight: shareMode === 'anyone' ? 800 : 600,
                fontSize: 12.5,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                boxShadow: shareMode === 'anyone' ? '0 2px 6px rgba(0,0,0,0.08)' : 'none',
                transition: 'all 0.15s ease',
              }}
            >
              <span>🌐</span>
              <span>Share with Anyone</span>
            </button>
          </div>

          {shareMode === 'savedClient' ? (
          /* Recipient Info Strip */
          <div
            style={{
              padding: '11px 14px',
              borderRadius: 12,
              backgroundColor: '#f8fafc',
              border: '1px solid #e2e8f0',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              flexShrink: 0,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                <div
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: '50%',
                    backgroundColor: '#059669',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 800,
                    fontSize: 14,
                    flexShrink: 0,
                  }}
                >
                  {recipientDisplayName.charAt(0).toUpperCase()}
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 800, color: '#0f172a' }}>{recipientDisplayName}</div>
                  {reqSummary && (
                    <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 1 }}>{reqSummary}</div>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {isPhoneValid && !editingPhone ? (
                  <button
                    type="button"
                    onClick={() => setEditingPhone(true)}
                    style={{
                      padding: '4px 10px',
                      borderRadius: 99,
                      backgroundColor: '#ffffff',
                      border: '1px solid #cbd5e1',
                      fontSize: 12,
                      fontWeight: 700,
                      color: '#0f172a',
                      cursor: 'pointer',
                    }}
                    title="Click to change WhatsApp number"
                  >
                    📱 {format10DigitDisplay(phoneInput)}
                  </button>
                ) : (
                  <span style={{ fontSize: 11.5, fontWeight: 700, color: '#dc2626' }}>
                    Enter 10-digit WhatsApp number:
                  </span>
                )}
              </div>
            </div>

            {editingPhone && (
              <div style={{ paddingTop: 6, borderTop: '1px dashed #cbd5e1' }}>
                <PhoneInput
                  value={phoneInput}
                  onChange={(_full, raw) => {
                    setPhoneInput(raw);
                    setErrorMsg('');
                  }}
                  placeholder="98200 45678"
                  showValidationMessage
                />
                {phoneInput && !isPhoneValid && (
                  <div style={{ fontSize: 11, color: '#dc2626', marginTop: 3, fontWeight: 600 }}>
                    {phoneDigits.length}/10 digits entered
                  </div>
                )}
              </div>
            )}
          </div>
          ) : (
            /* Share with Anyone Card */
            <div
              style={{
                padding: '12px 14px',
                borderRadius: 12,
                backgroundColor: '#f8fafc',
                border: '1px solid #cbd5e1',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                flexShrink: 0,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 12.5, fontWeight: 800, color: '#0f172a' }}>
                  🌐 Send to Any Phone, Colleague, or WhatsApp Group
                </span>
                <span style={{ fontSize: 10.5, fontWeight: 700, color: '#475569', backgroundColor: '#e2e8f0', padding: '2px 7px', borderRadius: 99 }}>
                  CUSTOM OR BROADCAST
                </span>
              </div>

              <div>
                <PhoneInput
                  value={customPhone}
                  countryCode={customCountryCode}
                  onCountryCodeChange={setCustomCountryCode}
                  onChange={(_full, raw, code) => {
                    setCustomPhone(raw);
                    setCustomCountryCode(code);
                    setErrorMsg('');
                  }}
                  placeholder="Optional: 98200 12345 (or leave blank to pick chat)"
                  showValidationMessage={customPhoneDigits.length > 0}
                />
                <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>
                  {isCustomPhoneValid
                    ? `Ready to send directly to +${formatForWhatsApp(customPhone, customCountryCode)}.`
                    : 'Enter a 10-digit number above, or leave blank to pick any WhatsApp chat/group.'}
                </div>
              </div>

              <input
                type="email"
                value={customEmail}
                onChange={e => setCustomEmail(e.target.value)}
                placeholder="Optional: enter any email address to send via Email..."
                style={{
                  width: '100%',
                  padding: '8px 11px',
                  borderRadius: 8,
                  border: '1px solid #cbd5e1',
                  fontSize: 12.5,
                  outline: 'none',
                  boxSizing: 'border-box',
                  backgroundColor: '#ffffff',
                }}
              />
            </div>
          )}

          {errorMsg && (
            <div
              style={{
                padding: '9px 12px',
                borderRadius: 8,
                backgroundColor: '#fff1f2',
                border: '1px solid #fecdd3',
                color: '#dc2626',
                fontSize: 12.5,
                fontWeight: 600,
                flexShrink: 0,
              }}
            >
              {errorMsg}
            </div>
          )}

          {/* Search & Simple Filter Chips */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flexShrink: 0 }}>
            <div style={{ position: 'relative' }}>
              <SearchIcon
                size={14}
                color="#94a3b8"
                style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
              />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search property name, locality, or BHK..."
                style={{
                  width: '100%',
                  padding: '9px 12px 9px 34px',
                  borderRadius: 10,
                  border: '1px solid #cbd5e1',
                  fontSize: 13,
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setFilterMode('all')}
                style={{
                  padding: '4px 10px',
                  borderRadius: 99,
                  fontSize: 11.5,
                  fontWeight: 700,
                  border: filterMode === 'all' ? '1px solid #059669' : '1px solid #e2e8f0',
                  backgroundColor: filterMode === 'all' ? '#ecfdf5' : '#ffffff',
                  color: filterMode === 'all' ? '#047857' : '#475569',
                  cursor: 'pointer',
                }}
              >
                All ({linkedProps.length + otherAvailableProps.length})
              </button>
              {matchCount > 0 && (
                <button
                  type="button"
                  onClick={() => setFilterMode('match')}
                  style={{
                    padding: '4px 10px',
                    borderRadius: 99,
                    fontSize: 11.5,
                    fontWeight: 700,
                    border: filterMode === 'match' ? '1px solid #059669' : '1px solid #e2e8f0',
                    backgroundColor: filterMode === 'match' ? '#ecfdf5' : '#ffffff',
                    color: filterMode === 'match' ? '#047857' : '#475569',
                    cursor: 'pointer',
                  }}
                >
                  ★ Best Match ({matchCount})
                </button>
              )}
              {linkedProps.length > 0 && (
                <button
                  type="button"
                  onClick={() => setFilterMode('linked')}
                  style={{
                    padding: '4px 10px',
                    borderRadius: 99,
                    fontSize: 11.5,
                    fontWeight: 700,
                    border: filterMode === 'linked' ? '1px solid #059669' : '1px solid #e2e8f0',
                    backgroundColor: filterMode === 'linked' ? '#ecfdf5' : '#ffffff',
                    color: filterMode === 'linked' ? '#047857' : '#475569',
                    cursor: 'pointer',
                  }}
                >
                  Saved with Client ({linkedProps.length})
                </button>
              )}
            </div>
          </div>

          {/* Property Checklist */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, maxHeight: 225, overflowY: 'auto', paddingRight: 2, flexShrink: 0 }}>
            {visibleLinked.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 11.5, fontWeight: 800, color: '#047857', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Already Saved for {firstName} ({visibleLinked.length})
                  </span>
                  <span style={{ fontSize: 11, color: '#64748b' }}>Untick only to skip today</span>
                </div>
                {visibleLinked.map(p => renderPropertyRow(p, true))}
              </div>
            )}

            {visibleAvailable.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 11.5, fontWeight: 800, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Available Properties — Tap to Select More ({visibleAvailable.length})
                  </span>
                </div>
                {visibleAvailable.map(p => renderPropertyRow(p, false))}
              </div>
            )}

            {visibleLinked.length === 0 && visibleAvailable.length === 0 && (
              <div
                style={{
                  textAlign: 'center',
                  padding: '28px 16px',
                  borderRadius: 10,
                  border: '1px dashed #cbd5e1',
                  color: '#64748b',
                  fontSize: 13,
                }}
              >
                No matching properties found. You can still send a greeting on WhatsApp below.
              </div>
            )}
          </div>

          {/* Collapsible Message Preview / Editor */}
          <div style={{ border: '1px solid #e2e8f0', borderRadius: 10, overflow: 'hidden', backgroundColor: '#ffffff', flexShrink: 0 }}>
            <button
              type="button"
              onClick={() => {
                if (!showMessageEditor && !isMessageCustomized) {
                  setCustomMessage(generatedMessage);
                }
                setShowMessageEditor(v => !v);
              }}
              style={{
                width: '100%',
                padding: '9px 12px',
                backgroundColor: '#f8fafc',
                border: 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                cursor: 'pointer',
                fontSize: 12,
                fontWeight: 700,
                color: '#334155',
              }}
            >
              <span>Preview or Edit WhatsApp Message ({checkedProperties.length} selected)</span>
              <ChevronDownIcon
                size={14}
                color="#64748b"
                style={{ transform: showMessageEditor ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.15s ease' }}
              />
            </button>

            {showMessageEditor && (
              <div style={{ padding: 12, borderTop: '1px solid #e2e8f0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <span style={{ fontSize: 11, color: '#64748b' }}>
                    Message updates automatically when you tick properties above:
                  </span>
                  {isMessageCustomized && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsMessageCustomized(false);
                        setCustomMessage(generatedMessage);
                      }}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#059669',
                        fontSize: 11,
                        fontWeight: 700,
                        cursor: 'pointer',
                        textDecoration: 'underline',
                      }}
                    >
                      Reset Auto Message
                    </button>
                  )}
                </div>
                <textarea
                  rows={5}
                  value={activeMessage}
                  onChange={e => {
                    setCustomMessage(e.target.value);
                    setIsMessageCustomized(true);
                  }}
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: 8,
                    border: '1px solid #cbd5e1',
                    fontSize: 12,
                    fontFamily: 'inherit',
                    lineHeight: 1.5,
                    boxSizing: 'border-box',
                    resize: 'vertical',
                  }}
                />
              </div>
            )}
          </div>
        </div>

        {/* Sticky Footer */}
        <div
          style={{
            padding: '10px 16px calc(12px + env(safe-area-inset-bottom, 0px))',
            borderTop: '1px solid #e2e8f0',
            backgroundColor: '#f8fafc',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 8,
            flexShrink: 0,
          }}
        >
          <div style={{ fontSize: 12, color: '#475569', fontWeight: 600 }}>
            {checkedProperties.length > 0 ? (
              <span>
                <strong style={{ color: '#059669' }}>{checkedProperties.length} selected</strong>
                {shareMode === 'savedClient' && newlySelectedToLink.length > 0 && (
                  <span style={{ color: '#047857' }}> · +{newlySelectedToLink.length} new will link</span>
                )}
              </span>
            ) : (
              <span>0 selected · Sends greeting only</span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', width: '100%' }}>
            <button
              type="button"
              onClick={handleCopyMessage}
              disabled={saving}
              style={{
                padding: '9px 12px',
                borderRadius: 8,
                border: '1px solid #cbd5e1',
                backgroundColor: copied ? '#ecfdf5' : '#ffffff',
                color: copied ? '#047857' : '#334155',
                fontSize: 12.5,
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 5,
              }}
            >
              {copied ? <CheckIcon size={13} color="#059669" /> : <CopyIcon size={13} color="#475569" />}
              <span>{copied ? 'Copied!' : 'Copy'}</span>
            </button>

            {hasValidEmail && (
              <button
                type="button"
                onClick={handleSendEmail}
                disabled={saving}
                style={{
                  padding: '9px 12px',
                  borderRadius: 8,
                  border: '1px solid #cbd5e1',
                  backgroundColor: '#ffffff',
                  color: '#334155',
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 5,
                }}
              >
                <MailIcon size={13} color="#475569" />
                <span>Email</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleSendWhatsApp}
              disabled={saving}
              style={{
                flex: '1 1 160px',
                padding: '10px 14px',
                borderRadius: 9,
                border: 'none',
                backgroundColor: '#25D366',
                color: '#ffffff',
                fontSize: 13,
                fontWeight: 700,
                cursor: saving ? 'wait' : 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 7,
                boxShadow: '0 2px 8px rgba(37, 211, 102, 0.28)',
              }}
            >
              {saving ? (
                <SpinnerIcon size={15} color="#ffffff" />
              ) : (
                <WhatsAppIcon size={16} color="#ffffff" />
              )}
              <span>
                {saving
                  ? 'Saving & Opening...'
                  : shareMode === 'anyone'
                    ? isCustomPhoneValid
                      ? `Send to Number (${checkedProperties.length})`
                      : checkedProperties.length > 0
                        ? `Pick Chat & Send (${checkedProperties.length})`
                        : 'Pick Chat in WhatsApp'
                    : newlySelectedToLink.length > 0
                      ? `Save Link & Send (${checkedProperties.length})`
                      : checkedProperties.length > 0
                        ? `Send on WhatsApp (${checkedProperties.length})`
                        : 'Send Greeting on WhatsApp'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
