'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { 
  formatINR, 
  DEFAULT_BHK_OPTIONS, 
  DEFAULT_PROPERTY_TYPES,
  DEFAULT_PROPERTY_SPECS,
  DEFAULT_CONSTRUCTION_STAGES,
  DEFAULT_VASTU_FACINGS,
  DEFAULT_PARKING_OPTIONS,
  DEFAULT_PROPERTY_STATUSES
} from '@/lib/formatters';
import { openWhatsApp, openWhatsAppDirect, generatePropertyPitchWhatsApp } from '@/lib/whatsapp-engine';
import { InfoTooltip } from '@/components/ui/InfoTooltip';
import { Toast, ToastMessage } from '@/components/ui/Toast';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { ShareModal } from '@/components/ui/ShareModal';
import { SearchBar } from '@/components/ui/SearchBar';
import { FilterTabs } from '@/components/ui/FilterTabs';
import { Pagination } from '@/components/ui/Pagination';
import { EmptyState } from '@/components/ui/EmptyState';
import {
  HomeIcon,
  BuildingIcon,
  MapPinIcon,
  WhatsAppIcon,
  ShareIcon,
  EditIcon,
  TrashIcon,
  CopyIcon,
  ExternalLinkIcon,
  PlusIcon,
  KeyIcon,
  ChevronDownIcon,
  ListIcon,
  ClockIcon
} from '@/components/icons/NavIcons';
import { RecordHistoryDrawer } from '@/components/ui/RecordHistoryDrawer';
import { getStatusColorStyle } from '@/lib/theme';
import { StatusSelect } from '@/components/ui/StatusSelect';
import { CustomSelect } from '@/components/ui/CustomSelect';

export interface PropertyMedia {
  id: string;
  url: string;
  tag: string;
  isCover?: boolean;
}

interface Property {
  id: string;
  title: string;
  purpose?: 'For Sale' | 'For Rent';
  type: string;
  bhk?: string;
  locality?: string;
  city?: string;
  location?: string;
  price: number;
  status: string;
  carpetAreaSqFt?: number | string;
  description?: string;
  privateNotes?: string;
  furnishing?: string;
  possessionStatus?: string;
  vastuFacing?: string;
  parking?: string | number;
  bathrooms?: number | string;
  floorInfo?: string;
  securityDeposit?: number | string;
  leaseExpiry?: string;
  mapsUrl?: string;
  keyHolderPhone?: string;
  media?: PropertyMedia[];
  images?: string[];
  image?: string;
  listingType?: string;
  publicToken?: string;
  createdAt?: string;
  areaSqFt?: number | string;
}

const getStatusStyle = (s: string) => {
  const sc = getStatusColorStyle(s);
  return { bg: sc.bg, color: sc.text, border: sc.border };
};

const PropertyCardItem = React.memo(function PropertyCardItem({ 
  prop, 
  statusStyle, 
  priceFormatted,
  onCopyPitchLink,
  onShare,
  onHistory,
  onEdit,
  onDelete,
  onStatusChange,
  propertyStatuses
}: { 
  prop: Property; 
  statusStyle: { bg: string; color: string; border?: string }; 
  priceFormatted: string; 
  onCopyPitchLink?: (title: string) => void;
  onShare?: (prop: Property) => void;
  onHistory?: (prop: Property) => void;
  onEdit?: (prop: Property) => void;
  onDelete?: (prop: Property) => void;
  onStatusChange?: (id: string, newStatus: string) => void;
  propertyStatuses?: string[];
}) {
  const mediaList = prop.media && prop.media.length > 0 
    ? prop.media 
    : [{ id: '0', url: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=400&q=80', tag: 'Exterior' }];

  const [currentImgIndex, setCurrentImgIndex] = useState(0);
  const currentMedia = mediaList[currentImgIndex] || mediaList[0];
  const isRent = prop.purpose === 'For Rent' || prop.listingType === 'For Rent';

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentImgIndex(prev => (prev - 1 + mediaList.length) % mediaList.length);
  };

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentImgIndex(prev => (prev + 1) % mediaList.length);
  };

  return (
    <div 
      onClick={() => onEdit && onEdit(prop)}
      title="Click to view or edit property"
      style={{
        backgroundColor: '#fff', 
        border: '1px solid #e2e8f0', 
        borderRadius: 14,
        overflow: 'hidden', 
        transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)', 
        cursor: 'pointer',
        display: 'flex', 
        flexDirection: 'column',
        position: 'relative',
        boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
      }}
      onMouseEnter={e => { 
        (e.currentTarget as HTMLDivElement).style.transform = 'translateY(-3px)'; 
        (e.currentTarget as HTMLDivElement).style.boxShadow = '0 10px 24px -4px rgba(15,23,42,0.1)'; 
        (e.currentTarget as HTMLDivElement).style.borderColor = 'var(--primary, #059669)'; 
      }}
      onMouseLeave={e => { 
        (e.currentTarget as HTMLDivElement).style.transform = 'translateY(0)'; 
        (e.currentTarget as HTMLDivElement).style.boxShadow = '0 1px 3px rgba(0,0,0,0.05)'; 
        (e.currentTarget as HTMLDivElement).style.borderColor = '#e2e8f0'; 
      }}
    >
      <div style={{ width: '100%', height: 190, position: 'relative', backgroundColor: '#f1f5f9', overflow: 'hidden' }}>
        <img 
          src={currentMedia.url} 
          alt={prop.title} 
          style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.3s ease' }} 
        />
        
        {/* Purpose Badge (Buy vs Rent) */}
        <div style={{
          position: 'absolute', top: 12, left: 12,
          backgroundColor: isRent ? '#7e22ce' : '#0f172a', color: '#fff',
          padding: '4px 10px', borderRadius: 20, fontSize: 11, fontWeight: 700,
          boxShadow: '0 2px 6px rgba(0,0,0,0.25)', zIndex: 5,
          display: 'flex', alignItems: 'center', gap: 5,
          letterSpacing: '0.02em'
        }}>
          {isRent ? <BuildingIcon size={12} color="#fff" /> : <HomeIcon size={12} color="#fff" />}
          <span>{isRent ? 'FOR RENT' : 'FOR SALE'}</span>
        </div>

        {/* Top-Right: Status Badge / Select Dropdown */}
        <div style={{ position: 'absolute', top: 12, right: 12, zIndex: 6 }} onClick={e => e.stopPropagation()}>
          <StatusSelect
            value={prop.status}
            onChange={(newStatus) => onStatusChange && onStatusChange(prop.id, newStatus)}
            options={propertyStatuses || DEFAULT_PROPERTY_STATUSES}
            variant="pill"
            size="sm"
            align="right"
          />
        </div>

        {/* Media Tag if available */}
        {currentMedia.tag && (
          <div style={{
            position: 'absolute', bottom: 10, left: 10,
            backgroundColor: 'rgba(15, 23, 42, 0.75)', color: '#fff',
            backdropFilter: 'blur(4px)',
            padding: '3px 8px', borderRadius: 6, fontSize: 11, fontWeight: 600,
            zIndex: 5
          }}>
            {currentMedia.tag}
          </div>
        )}

        {/* Forward & Backward Controls on Card */}
        {mediaList.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous photo"
              style={{
                position: 'absolute', left: 8, top: '50%', transform: 'translateY(-50%)',
                width: 28, height: 28, borderRadius: '50%',
                backgroundColor: 'rgba(15, 23, 42, 0.65)', color: '#fff',
                border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                zIndex: 6, transition: 'all 0.15s ease', fontSize: 16
              }}
              onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'rgba(15, 23, 42, 0.95)')}
              onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'rgba(15, 23, 42, 0.65)')}
            >
              ‹
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next photo"
              style={{
                position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)',
                width: 28, height: 28, borderRadius: '50%',
                backgroundColor: 'rgba(15, 23, 42, 0.65)', color: '#fff',
                border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                zIndex: 6, transition: 'all 0.15s ease', fontSize: 16
              }}
              onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'rgba(15, 23, 42, 0.95)')}
              onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'rgba(15, 23, 42, 0.65)')}
            >
              ›
            </button>
            <div style={{
              position: 'absolute', bottom: 10, right: 10,
              backgroundColor: 'rgba(0, 0, 0, 0.65)', color: '#fff',
              padding: '2px 7px', borderRadius: 10, fontSize: 10, fontWeight: 700,
              zIndex: 5
            }}>
              {currentImgIndex + 1}/{mediaList.length}
            </div>
          </>
        )}
      </div>

      <div style={{ padding: '16px 18px', flex: 1, display: 'flex', flexDirection: 'column' }}>
        <div style={{ fontSize: 19, fontWeight: 800, color: '#0f172a', marginBottom: 4, display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
          <span>{priceFormatted}{isRent ? <span style={{ fontSize: 12, fontWeight: 500, color: '#64748b' }}> / mo</span> : ''}</span>
          <span style={{ fontSize: 11.5, fontWeight: 600, color: '#64748b', backgroundColor: '#f1f5f9', padding: '2px 8px', borderRadius: 6 }}>{prop.type}</span>
        </div>
        <div style={{ fontSize: 14.5, fontWeight: 700, color: '#0f172a', marginBottom: 4, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {prop.bhk ? `${prop.bhk} • ` : ''}{prop.title}
        </div>
        <div style={{ fontSize: 12.5, color: '#64748b', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 4 }}>
          <MapPinIcon size={13} color="#94a3b8" />
          <span>{prop.locality || prop.city || 'Prime Location'}</span>
        </div>

        {/* Specs Badges Row */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
          {prop.carpetAreaSqFt && (
            <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 6, backgroundColor: '#f8fafc', color: '#334155', border: '1px solid #e2e8f0' }}>
              {prop.carpetAreaSqFt} sq.ft.
            </span>
          )}
          {prop.possessionStatus && (
            <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 6, backgroundColor: '#f0fdf4', color: '#166534', border: '1px solid #bbf7d0' }}>
              {prop.possessionStatus}
            </span>
          )}
          {prop.vastuFacing && prop.vastuFacing !== 'Not Applicable' && (
            <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 6, backgroundColor: '#eff6ff', color: '#1e40af', border: '1px solid #bfdbfe' }}>
              {prop.vastuFacing}
            </span>
          )}
          {prop.furnishing && (
            <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 6, backgroundColor: '#faf5ff', color: '#6b21a8', border: '1px solid #e9d5ff' }}>
              {prop.furnishing}
            </span>
          )}
          {prop.parking && (
            <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 6, backgroundColor: '#fffbeb', color: '#92400e', border: '1px solid #fde68a' }}>
              {prop.parking}
            </span>
          )}
        </div>
        
        {/* Visible Listing URL bar */}
        {(() => {
          const listingToken = prop.publicToken || prop.id;
          const listingPath = `/p/${listingToken}`;
          return (
            <div 
              onClick={(e) => {
                e.stopPropagation();
                const fullUrl = `${window.location.origin}${listingPath}`;
                navigator.clipboard.writeText(fullUrl);
                if (onCopyPitchLink) {
                  onCopyPitchLink(prop.title);
                }
              }}
              title="Click to copy public brochure URL"
              style={{
                marginTop: 'auto',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                backgroundColor: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: 8,
                padding: '6px 10px',
                marginBottom: 10,
                fontSize: 12,
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={e => {
                e.currentTarget.style.backgroundColor = '#f1f5f9';
                e.currentTarget.style.borderColor = '#cbd5e1';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.backgroundColor = '#f8fafc';
                e.currentTarget.style.borderColor = '#e2e8f0';
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, overflow: 'hidden' }}>
                <ExternalLinkIcon size={12} color="#64748b" />
                <span style={{ fontWeight: 600, color: '#334155', fontSize: 11.5, flexShrink: 0 }}>Brochure:</span>
                <span style={{ color: '#2563eb', fontWeight: 600, fontSize: 11.5, textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                  {listingPath}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0, paddingLeft: 6 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: '#2563eb', backgroundColor: '#eff6ff', padding: '2px 6px', borderRadius: 4, border: '1px solid #bfdbfe', display: 'flex', alignItems: 'center', gap: 3 }}>
                  <CopyIcon size={11} color="#2563eb" />
                  <span>Copy</span>
                </span>
                <a
                  href={listingPath}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={e => e.stopPropagation()}
                  title="Open live brochure page"
                  style={{ fontSize: 11, fontWeight: 700, color: '#475569', backgroundColor: '#fff', padding: '3px 6px', borderRadius: 4, border: '1px solid #cbd5e1', textDecoration: 'none', display: 'flex', alignItems: 'center' }}
                >
                  <ExternalLinkIcon size={11} color="#475569" />
                </a>
              </div>
            </div>
          );
        })()}

        {/* Action Buttons Row */}
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          {/* Primary WhatsApp Share Button */}
          <button 
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (onShare) {
                onShare(prop);
              } else {
                const msg = generatePropertyPitchWhatsApp(prop as any);
                openWhatsApp(msg);
              }
            }}
            title="Share on WhatsApp with Photo Card & details"
            style={{
              flex: 1,
              minWidth: 0,
              backgroundColor: '#25D366',
              color: '#ffffff',
              border: 'none',
              borderRadius: 8,
              padding: '8px 10px',
              fontSize: 12,
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'all 0.15s ease',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              boxShadow: '0 2px 6px rgba(37, 211, 102, 0.2)'
            }}
            onMouseEnter={e => {
              e.currentTarget.style.backgroundColor = '#22c55e';
            }}
            onMouseLeave={e => {
              e.currentTarget.style.backgroundColor = '#25D366';
            }}
          >
            <WhatsAppIcon size={15} color="#ffffff" style={{ flexShrink: 0 }} />
            <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>WhatsApp Pitch</span>
          </button>
          
          {/* History Button */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onHistory && onHistory(prop);
            }}
            title="View Property Event History"
            aria-label="View Property Event History"
            style={{
              width: 32,
              height: 32,
              padding: 0,
              flexShrink: 0,
              backgroundColor: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: 7,
              color: '#475569',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.15s ease'
            }}
          >
            <ClockIcon size={14} color="#475569" />
          </button>

          {/* Edit Button (Icon-only with hover tooltip) */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onEdit && onEdit(prop);
            }}
            title="Edit Property"
            aria-label="Edit Property"
            style={{
              width: 32,
              height: 32,
              padding: 0,
              flexShrink: 0,
              backgroundColor: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: 7,
              color: '#475569',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.15s ease'
            }}
            onMouseEnter={e => {
              e.currentTarget.style.backgroundColor = '#f8fafc';
              e.currentTarget.style.borderColor = '#cbd5e1';
            }}
            onMouseLeave={e => {
              e.currentTarget.style.backgroundColor = '#ffffff';
              e.currentTarget.style.borderColor = '#e2e8f0';
            }}
          >
            <EditIcon size={14} color="#475569" />
          </button>

          {/* Delete Button (Icon-only with hover tooltip) */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDelete && onDelete(prop);
            }}
            title="Delete Property"
            aria-label="Delete Property"
            style={{
              width: 32,
              height: 32,
              padding: 0,
              flexShrink: 0,
              backgroundColor: '#fff1f2',
              border: '1px solid #fecdd3',
              borderRadius: 7,
              color: '#dc2626',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.15s ease'
            }}
            onMouseEnter={e => {
              e.currentTarget.style.backgroundColor = '#fee2e2';
              e.currentTarget.style.borderColor = '#fca5a5';
            }}
            onMouseLeave={e => {
              e.currentTarget.style.backgroundColor = '#fff1f2';
              e.currentTarget.style.borderColor = '#fecdd3';
            }}
          >
            <TrashIcon size={14} color="#dc2626" />
          </button>
        </div>
      </div>
    </div>
  );
});

const PropertyListItem = React.memo(function PropertyListItem({
  prop,
  statusStyle,
  priceFormatted,
  isExpanded,
  onToggleExpand,
  onCopyPitchLink,
  onShare,
  onHistory,
  onEdit,
  onDelete,
  onStatusChange,
  propertyStatuses
}: {
  prop: Property;
  statusStyle: { bg: string; color: string; border?: string };
  priceFormatted: string;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onCopyPitchLink?: (title: string) => void;
  onShare?: (prop: Property) => void;
  onHistory?: (prop: Property) => void;
  onEdit?: (prop: Property) => void;
  onDelete?: (prop: Property) => void;
  onStatusChange?: (id: string, newStatus: string) => void;
  propertyStatuses?: string[];
}) {
  const isRent = prop.purpose === 'For Rent' || prop.listingType === 'For Rent';
  const mediaList = prop.media && prop.media.length > 0 ? prop.media : [{ url: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=600&auto=format&fit=crop&q=80', tag: 'Exterior' }];
  const thumbUrl = mediaList[0].url;

  return (
    <div
      style={{
        backgroundColor: '#ffffff',
        border: '1px solid var(--border, #e2e8f0)',
        borderRadius: 12,
        boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
        overflow: 'hidden',
        transition: 'all 0.15s ease'
      }}
    >
      {/* Compact Row */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          padding: '10px 12px',
          gap: 12,
          cursor: 'pointer'
        }}
        onClick={onToggleExpand}
      >
        {/* Thumbnail */}
        <div style={{ position: 'relative', width: 68, height: 68, borderRadius: 8, overflow: 'hidden', flexShrink: 0, backgroundColor: '#f1f5f9' }}>
          <img src={thumbUrl} alt={prop.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          <span style={{
            position: 'absolute', bottom: 2, left: 2,
            backgroundColor: isRent ? '#7e22ce' : '#0f172a', color: '#fff',
            fontSize: 9, fontWeight: 800, padding: '1px 5px', borderRadius: 4
          }}>
            {isRent ? 'RENT' : 'SALE'}
          </span>
        </div>

        {/* Content */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 6, marginBottom: 2 }}>
            <span style={{ fontSize: 16, fontWeight: 800, color: '#0f172a' }}>
              {priceFormatted}
              {isRent && <span style={{ fontSize: 11, fontWeight: 500, color: '#64748b' }}>/mo</span>}
            </span>
            <div onClick={e => e.stopPropagation()} style={{ flexShrink: 0 }}>
              <StatusSelect
                value={prop.status}
                onChange={(newStatus) => onStatusChange && onStatusChange(prop.id, newStatus)}
                options={propertyStatuses || DEFAULT_PROPERTY_STATUSES}
                variant="pill"
                size="sm"
                align="right"
              />
            </div>
          </div>

          <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {prop.bhk ? `${prop.bhk} • ` : ''}{prop.title}
          </div>

          <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2, display: 'flex', alignItems: 'center', gap: 4 }}>
            <MapPinIcon size={11} color="#94a3b8" />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {prop.locality || prop.city || 'Prime Location'}
            </span>
          </div>
        </div>

        {/* Chevron */}
        <div style={{ padding: '6px', color: '#94a3b8', flexShrink: 0 }}>
          <ChevronDownIcon size={14} color="#64748b" style={{ transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }} />
        </div>
      </div>

      {/* Expanded Details on tap */}
      {isExpanded && (
        <div style={{ backgroundColor: '#f8fafc', borderTop: '1px solid #f1f5f9', padding: '12px 14px', fontSize: 12 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
            <span style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', padding: '2px 8px', borderRadius: 4, color: '#475569' }}>
              Type: <strong>{prop.type}</strong>
            </span>
            {prop.carpetAreaSqFt && (
              <span style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', padding: '2px 8px', borderRadius: 4, color: '#475569' }}>
                Area: <strong>{prop.carpetAreaSqFt} sq.ft</strong>
              </span>
            )}
            {prop.possessionStatus && (
              <span style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', padding: '2px 8px', borderRadius: 4, color: '#475569' }}>
                {prop.possessionStatus}
              </span>
            )}
          </div>

          {prop.description && (
            <div style={{ color: '#475569', lineHeight: 1.4, marginBottom: 10 }}>
              {prop.description}
            </div>
          )}

          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
            <button
              type="button"
              onClick={() => onShare && onShare(prop)}
              style={{ flex: 1, padding: '7px 10px', backgroundColor: '#25D366', color: '#fff', border: 'none', borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}
            >
              <WhatsAppIcon size={13} color="#fff" /> Pitch
            </button>
            <button
              type="button"
              onClick={() => onCopyPitchLink && onCopyPitchLink(prop.title)}
              style={{ flex: 1, padding: '7px 10px', backgroundColor: '#fff', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, color: '#334155' }}
            >
              <CopyIcon size={13} color="#475569" /> Link
            </button>
            <button
              type="button"
              onClick={() => onHistory && onHistory(prop)}
              title="Property History"
              style={{ padding: '7px 10px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 7, fontSize: 12, fontWeight: 600, cursor: 'pointer', color: '#475569', display: 'flex', alignItems: 'center', gap: 4 }}
            >
              <ClockIcon size={13} color="#475569" />
            </button>
            <button
              type="button"
              onClick={() => onEdit && onEdit(prop)}
              style={{ padding: '7px 10px', backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 7, fontSize: 12, fontWeight: 600, cursor: 'pointer', color: '#475569' }}
            >
              <EditIcon size={13} color="#475569" />
            </button>
            <button
              type="button"
              onClick={() => onDelete && onDelete(prop)}
              style={{ padding: '7px 10px', backgroundColor: '#fff1f2', border: '1px solid #fecdd3', borderRadius: 7, fontSize: 12, fontWeight: 600, cursor: 'pointer', color: '#dc2626' }}
            >
              <TrashIcon size={13} color="#dc2626" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
});

export default function PropertiesPage() {
  const [data, setData] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('Available');
  const [purposeFilter, setPurposeFilter] = useState<'All' | 'Buy' | 'Rent'>('All');
  const [sortBy, setSortBy] = useState('newest');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [mobileListFormat, setMobileListFormat] = useState<'compact' | 'table'>('compact');
  const [expandedPropertyIds, setExpandedPropertyIds] = useState<Record<string, boolean>>({});
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);
  const [sharingProperty, setSharingProperty] = useState<Property | null>(null);
  const [historyProperty, setHistoryProperty] = useState<Property | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  
  const [showModal, setShowModal] = useState(false);
  const [editingProperty, setEditingProperty] = useState<Property | null>(null);
  const [deletingProperty, setDeletingProperty] = useState<Property | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, filter, purposeFilter, sortBy]);



  const isPropertyRent = useCallback((p: Property) => {
    return p.purpose === 'For Rent' || p.listingType === 'For Rent';
  }, []);

  const handleCopyPitchLink = useCallback((title: string) => {
    setToast({
      id: Date.now().toString(),
      type: 'success',
      title: 'Pitch Link Copied! 📋',
      message: `Ready to send: Public showcase link for "${title}" copied to clipboard.`
    });
  }, []);

  const handleStatusChange = useCallback(async (propertyId: string, newStatus: string) => {
    setData(prev => prev.map(p => p.id === propertyId ? { ...p, status: newStatus } : p));
    try {
      const res = await fetch('/api/properties', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: propertyId, status: newStatus })
      });
      if (res.ok) {
        setToast({
          id: Date.now().toString(),
          type: 'success',
          title: 'Status Updated',
          message: `Property status updated to "${newStatus}".`
        });
      } else {
        setToast({
          id: Date.now().toString(),
          type: 'error',
          title: 'Update Failed',
          message: 'Failed to update property status on server.'
        });
      }
    } catch (err) {
      console.error('Failed to update status', err);
      setToast({
        id: Date.now().toString(),
        type: 'error',
        title: 'Network Error',
        message: 'Network error while updating property status.'
      });
    }
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && showModal) setShowModal(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showModal]);

  // Dynamic Agency Configurations
  const [bhkOptions, setBhkOptions] = useState<string[]>(DEFAULT_BHK_OPTIONS);
  const [propertyTypes, setPropertyTypes] = useState<string[]>(DEFAULT_PROPERTY_TYPES);
  const [propertySpecs, setPropertySpecs] = useState<string[]>(DEFAULT_PROPERTY_SPECS);
  const [constructionStages, setConstructionStages] = useState<string[]>(DEFAULT_CONSTRUCTION_STAGES);
  const [vastuOptions, setVastuOptions] = useState<string[]>(DEFAULT_VASTU_FACINGS);
  const [parkingOptions, setParkingOptions] = useState<string[]>(DEFAULT_PARKING_OPTIONS);
  const [propertyStatuses, setPropertyStatuses] = useState<string[]>(DEFAULT_PROPERTY_STATUSES);

  // Form State - Nothing pre-selected by default
  const [formData, setFormData] = useState({
    title: '', purpose: '', type: '', bhk: '',
    city: '', locality: '', price: '', carpetAreaSqFt: '', status: '',
    furnishing: '',
    possessionStatus: '',
    vastuFacing: '',
    parking: '',
    bathrooms: '',
    floorInfo: '',
    securityDeposit: '',
    leaseExpiry: '',
    mapsUrl: '',
    keyHolderPhone: '',
    description: '', privateNotes: ''
  });
  
  // Media State
  const [mediaItems, setMediaItems] = useState<PropertyMedia[]>([]);
  const [newMediaUrl, setNewMediaUrl] = useState('');
  const [newMediaTag, setNewMediaTag] = useState('');

  const loadData = () => {
    fetch('/api/properties')
      .then(res => res.json())
      .then(json => {
        if (json.properties) setData(json.properties);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();

    // Check localStorage agency configs for instant sync
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('agentladders_agency_configs');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed.bhkOptions) && parsed.bhkOptions.length > 0) setBhkOptions(parsed.bhkOptions);
          if (Array.isArray(parsed.propertyTypes) && parsed.propertyTypes.length > 0) setPropertyTypes(parsed.propertyTypes);
          if (Array.isArray(parsed.propertySpecs) && parsed.propertySpecs.length > 0) setPropertySpecs(parsed.propertySpecs);
          if (Array.isArray(parsed.constructionStages) && parsed.constructionStages.length > 0) setConstructionStages(parsed.constructionStages);
          if (Array.isArray(parsed.vastuOptions) && parsed.vastuOptions.length > 0) setVastuOptions(parsed.vastuOptions);
          if (Array.isArray(parsed.parkingOptions) && parsed.parkingOptions.length > 0) setParkingOptions(parsed.parkingOptions);
          if (Array.isArray(parsed.propertyStatuses) && parsed.propertyStatuses.length > 0) setPropertyStatuses(parsed.propertyStatuses);
        }
      } catch {}
    }

    // Refresh agency configs from API
    fetch('/api/settings')
      .then(res => res.json())
      .then(data => {
        if (data.agency) {
          if (Array.isArray(data.agency.bhkOptions) && data.agency.bhkOptions.length > 0) setBhkOptions(data.agency.bhkOptions);
          if (Array.isArray(data.agency.propertyTypes) && data.agency.propertyTypes.length > 0) setPropertyTypes(data.agency.propertyTypes);
          if (Array.isArray(data.agency.propertySpecs) && data.agency.propertySpecs.length > 0) setPropertySpecs(data.agency.propertySpecs);
          if (Array.isArray(data.agency.constructionStages) && data.agency.constructionStages.length > 0) setConstructionStages(data.agency.constructionStages);
          if (Array.isArray(data.agency.vastuOptions) && data.agency.vastuOptions.length > 0) setVastuOptions(data.agency.vastuOptions);
          if (Array.isArray(data.agency.parkingOptions) && data.agency.parkingOptions.length > 0) setParkingOptions(data.agency.parkingOptions);
          if (Array.isArray(data.agency.propertyStatuses) && data.agency.propertyStatuses.length > 0) setPropertyStatuses(data.agency.propertyStatuses);
        }
      })
      .catch(() => {});

    if (typeof window !== 'undefined' && window.location.search.includes('new=true')) {
      handleOpenAdd();
    }

    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'agentladders_agency_configs' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed.bhkOptions) && parsed.bhkOptions.length > 0) setBhkOptions(parsed.bhkOptions);
          if (Array.isArray(parsed.propertyTypes) && parsed.propertyTypes.length > 0) setPropertyTypes(parsed.propertyTypes);
          if (Array.isArray(parsed.propertySpecs) && parsed.propertySpecs.length > 0) setPropertySpecs(parsed.propertySpecs);
          if (Array.isArray(parsed.constructionStages) && parsed.constructionStages.length > 0) setConstructionStages(parsed.constructionStages);
          if (Array.isArray(parsed.vastuOptions) && parsed.vastuOptions.length > 0) setVastuOptions(parsed.vastuOptions);
          if (Array.isArray(parsed.parkingOptions) && parsed.parkingOptions.length > 0) setParkingOptions(parsed.parkingOptions);
          if (Array.isArray(parsed.propertyStatuses) && parsed.propertyStatuses.length > 0) setPropertyStatuses(parsed.propertyStatuses);
        } catch {}
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const handleOpenAdd = useCallback(() => {
    setEditingProperty(null);
    setFormData({
      title: '', purpose: '', type: '', bhk: '',
      city: '', locality: '', price: '', carpetAreaSqFt: '', status: '',
      furnishing: '',
      possessionStatus: '',
      vastuFacing: '',
      parking: '',
      bathrooms: '',
      floorInfo: '',
      securityDeposit: '',
      leaseExpiry: '',
      mapsUrl: '',
      keyHolderPhone: '',
      description: '', privateNotes: ''
    });
    setMediaItems([]);
    setShowModal(true);
  }, []);

  const handleOpenEdit = useCallback((prop: Property) => {
    setEditingProperty(prop);
    setFormData({
      title: prop.title || '',
      purpose: (prop.purpose || prop.listingType || 'For Sale') as any,
      type: prop.type || 'Apartment',
      bhk: prop.bhk || '2 BHK',
      city: prop.city || 'Mumbai',
      locality: prop.locality || '',
      price: prop.price !== undefined ? prop.price.toString() : '',
      carpetAreaSqFt: prop.carpetAreaSqFt !== undefined ? prop.carpetAreaSqFt.toString() : '',
      status: prop.status || 'Available',
      furnishing: prop.furnishing || propertySpecs[0] || 'Semi-Furnished',
      possessionStatus: prop.possessionStatus || constructionStages[0] || 'Ready to Move (OC Received)',
      vastuFacing: prop.vastuFacing || vastuOptions[0] || 'East Facing (Vastu Compliant)',
      parking: (prop.parking !== undefined && prop.parking !== null) ? prop.parking.toString() : (parkingOptions[0] || '1 Covered Car Park'),
      bathrooms: (prop.bathrooms !== undefined && prop.bathrooms !== null) ? prop.bathrooms.toString() : '2',
      floorInfo: prop.floorInfo || '',
      securityDeposit: prop.securityDeposit !== undefined && prop.securityDeposit !== null ? String(prop.securityDeposit) : '',
      leaseExpiry: prop.leaseExpiry || '',
      mapsUrl: prop.mapsUrl || '',
      keyHolderPhone: prop.keyHolderPhone || '',
      description: prop.description || '',
      privateNotes: prop.privateNotes || ''
    });
    const existingMedia = (Array.isArray(prop.media) && prop.media.length > 0)
      ? prop.media
      : (Array.isArray(prop.images) && prop.images.length > 0
          ? prop.images.map((img: string, i: number) => ({
              id: 'm_' + i,
              url: img,
              tag: i === 0 ? 'Exterior / Facade' : 'Property Photo',
              isCover: i === 0
            }))
          : []);
    setMediaItems(existingMedia);
    setShowModal(true);
  }, [propertySpecs, constructionStages, vastuOptions, parkingOptions]);

  const handleConfirmDelete = useCallback(async () => {
    if (!deletingProperty) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/properties?id=${encodeURIComponent(deletingProperty.id)}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        setData(prev => prev.filter(p => p.id !== deletingProperty.id));
        if (editingProperty?.id === deletingProperty.id) {
          setShowModal(false);
          setEditingProperty(null);
        }
        setToast({
          id: Date.now().toString(),
          type: 'success',
          title: 'Property Deleted 🗑️',
          message: `"${deletingProperty.title}" has been successfully removed from your inventory.`
        });
      } else {
        setToast({
          id: Date.now().toString(),
          type: 'error',
          title: 'Delete Failed',
          message: 'Could not delete property. Please try again.'
        });
      }
    } catch (err) {
      console.error(err);
      setToast({
        id: Date.now().toString(),
        type: 'error',
        title: 'Network Error',
        message: 'Could not connect to server to delete property.'
      });
    } finally {
      setIsDeleting(false);
      setDeletingProperty(null);
    }
  }, [deletingProperty, editingProperty]);

  const handleAddMediaUrl = useCallback(() => {
    if (!newMediaUrl) return;
    setMediaItems(prev => [
      ...prev,
      {
        id: Date.now().toString(),
        url: newMediaUrl,
        tag: newMediaTag || 'General',
        isCover: prev.length === 0
      }
    ]);
    setNewMediaUrl('');
    setNewMediaTag('');
  }, [newMediaUrl, newMediaTag]);

  const handleFileUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    if (!file.type.startsWith('image/')) {
      setToast({
        id: Date.now().toString(),
        type: 'warning',
        title: 'Unsupported File',
        message: 'Please upload an image file (JPG, PNG, WebP).'
      });
      e.target.value = '';
      return;
    }

    if (file.size > 2.5 * 1024 * 1024) {
      setToast({
        id: Date.now().toString(),
        type: 'warning',
        title: 'Image Too Large',
        message: 'Please select an image smaller than 2.5 MB for reliable cloud storage.'
      });
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      setMediaItems(prev => [
        ...prev,
        {
          id: Date.now().toString(),
          url: dataUrl,
          tag: newMediaTag || 'General',
          isCover: prev.length === 0
        }
      ]);
      setNewMediaTag('');
    };
    reader.readAsDataURL(file);

    // Reset file input
    e.target.value = '';
  }, [newMediaTag]);

  const handleRemoveMedia = useCallback((id: string) => {
    setMediaItems(prev => prev.filter(m => m.id !== id));
  }, []);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();

    const cleanTitle = (formData.title || '').trim();
    if (!cleanTitle || cleanTitle.length < 2) {
      setToast({
        id: Date.now().toString(),
        type: 'error',
        title: 'Title Required',
        message: 'Please enter a property title / project name (at least 2 characters).'
      });
      return;
    }
    const priceNum = Number(formData.price);
    if (!formData.price || isNaN(priceNum) || priceNum <= 0) {
      setToast({
        id: Date.now().toString(),
        type: 'error',
        title: 'Price Required',
        message: 'Please enter a valid property price greater than ₹0.'
      });
      return;
    }
    if (!formData.status || !formData.status.trim()) {
      setToast({
        id: Date.now().toString(),
        type: 'error',
        title: 'Status Required',
        message: 'Please select a property listing status.'
      });
      return;
    }
    if (!formData.type || !formData.type.trim()) {
      setToast({
        id: Date.now().toString(),
        type: 'error',
        title: 'Asset Type Required',
        message: 'Please select a property asset type (e.g. Apartment, Villa).'
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        ...(editingProperty ? { id: editingProperty.id } : {}),
        ...formData,
        price: Number(formData.price),
        carpetAreaSqFt: Number(formData.carpetAreaSqFt),
        media: mediaItems
      };
      const method = editingProperty ? 'PUT' : 'POST';
      const res = await fetch('/api/properties', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const json = await res.json();
      if (res.ok) {
        setShowModal(false);
        if (editingProperty) {
          setData(prev => prev.map(p => p.id === editingProperty.id ? { ...p, ...json.property } : p));
          setToast({
            id: Date.now().toString(),
            type: 'success',
            title: 'Property Updated! ✏️',
            message: `"${formData.title}" has been updated in inventory.`
          });
          setEditingProperty(null);
        } else {
          setData(prev => [json.property, ...prev]);
          setToast({
            id: Date.now().toString(),
            type: 'success',
            title: 'Property Added! 🏠',
            message: `"${formData.title}" has been added to properties.`
          });
        }
        loadData();
        setFormData({ 
          title: '', purpose: '', type: '', bhk: '', 
          city: '', locality: '', price: '', carpetAreaSqFt: '', status: '',
          furnishing: '',
          possessionStatus: '',
          vastuFacing: '',
          parking: '',
          bathrooms: '',
          floorInfo: '',
          securityDeposit: '',
          leaseExpiry: '',
          mapsUrl: '',
          keyHolderPhone: '',
          description: '', privateNotes: '' 
        });
        setMediaItems([]);
      } else {
        setToast({
          id: Date.now().toString(),
          type: 'error',
          title: 'Save Failed',
          message: json.error || 'Failed to save property'
        });
      }
    } catch (err) {
      console.error(err);
      setToast({
        id: Date.now().toString(),
        type: 'error',
        title: 'Network Error',
        message: 'Could not connect to server to save property.'
      });
    } finally {
      setIsSubmitting(false);
    }
  }, [editingProperty, formData, mediaItems, propertySpecs, constructionStages, vastuOptions, parkingOptions]);

  // Helper to check status match
  const matchesStatus = useCallback((p: Property, targetStatus: string) => {
    if (targetStatus === 'All') return true;
    if (targetStatus === 'Rented') {
      const s = p.status?.toLowerCase() || '';
      return p.status === 'Rented' || s.includes('rent') || s.includes('lease');
    }
    return p.status === targetStatus;
  }, []);

  // Helper to check purpose match
  const matchesPurpose = useCallback((p: Property, targetPurpose: 'All' | 'Buy' | 'Rent') => {
    if (targetPurpose === 'All') return true;
    const isRent = isPropertyRent(p);
    if (targetPurpose === 'Rent') return isRent;
    if (targetPurpose === 'Buy') return !isRent;
    return true;
  }, [isPropertyRent]);

  // Faceted Purpose Counts (Context-aware based on current Status filter and Search)
  const purposeCounts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const dataForPurpose = data.filter(p => {
      if (!matchesStatus(p, filter)) return false;
      if (q && !(p.title?.toLowerCase().includes(q) || p.locality?.toLowerCase().includes(q) || p.bhk?.toLowerCase().includes(q))) return false;
      return true;
    });

    let buy = 0;
    let rent = 0;
    for (let i = 0; i < dataForPurpose.length; i++) {
      if (isPropertyRent(dataForPurpose[i])) rent++;
      else buy++;
    }
    return { all: dataForPurpose.length, buy, rent };
  }, [data, filter, search, matchesStatus, isPropertyRent]);

  // Faceted Status Counts (Context-aware based on current Purpose filter and Search)
  const statusCounts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const dataForStatus = data.filter(p => {
      if (!matchesPurpose(p, purposeFilter)) return false;
      if (q && !(p.title?.toLowerCase().includes(q) || p.locality?.toLowerCase().includes(q) || p.bhk?.toLowerCase().includes(q))) return false;
      return true;
    });

    const counts: Record<string, number> = {
      all: dataForStatus.length
    };
    propertyStatuses.forEach(st => {
      counts[st] = dataForStatus.filter(p => matchesStatus(p, st)).length;
    });
    return counts;
  }, [data, purposeFilter, search, propertyStatuses, matchesPurpose, matchesStatus]);

  // Memoized Filtered Properties
  const filteredData = useMemo(() => {
    const q = search.trim().toLowerCase();
    const matches = data.filter(p => {
      if (!matchesPurpose(p, purposeFilter)) return false;
      if (!matchesStatus(p, filter)) return false;
      if (q) {
        return (
          p.title?.toLowerCase().includes(q) ||
          p.locality?.toLowerCase().includes(q) ||
          p.bhk?.toLowerCase().includes(q)
        );
      }
      return true;
    });

    return [...matches].sort((a, b) => {
      if (sortBy === 'oldest') {
        return new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime();
      } else if (sortBy === 'price_desc') {
        return (Number(b.price) || 0) - (Number(a.price) || 0);
      } else if (sortBy === 'price_asc') {
        return (Number(a.price) || 0) - (Number(b.price) || 0);
      } else if (sortBy === 'title_asc') {
        return (a.title || '').localeCompare(b.title || '');
      } else if (sortBy === 'area_desc') {
        const areaA = Number(a.carpetAreaSqFt) || Number(a.areaSqFt) || 0;
        const areaB = Number(b.carpetAreaSqFt) || Number(b.areaSqFt) || 0;
        return areaB - areaA;
      } else {
        return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
      }
    });
  }, [data, purposeFilter, filter, search, isPropertyRent, sortBy]);

  // Memoized Pagination calculations
  const totalPages = useMemo(() => Math.max(1, Math.ceil(filteredData.length / pageSize)), [filteredData.length, pageSize]);
  const paginatedProperties = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredData.slice(start, start + pageSize);
  }, [filteredData, currentPage, pageSize]);

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', flexDirection: 'column', gap: 12 }}>
        <div style={{ width: 36, height: 36, border: '3px solid #e2e8f0', borderTopColor: 'var(--primary)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        <span style={{ color: '#64748b', fontSize: 14 }}>Loading properties...</span>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  return (
    <>
      {showModal && (
        <div 
          onClick={() => setShowModal(false)} 
          style={{ 
            position: 'fixed', 
            top: 0, 
            left: 0, 
            right: 0, 
            bottom: 0, 
            backgroundColor: 'rgba(0,0,0,0.55)', 
            zIndex: 9999, 
            display: 'flex', 
            justifyContent: 'flex-end' 
          }}
        >
          <div 
            onClick={e => e.stopPropagation()} 
            className="responsive-drawer" 
            style={{ 
              backgroundColor: '#fff', 
              overflowY: 'auto', 
              display: 'flex', 
              height: '100dvh',
              maxHeight: '100dvh',
              flexDirection: 'column', 
              boxShadow: '-6px 0 30px rgba(0,0,0,0.2)',
              width: '100%',
              maxWidth: '540px'
            }}
          >
            <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'sticky', top: 0, backgroundColor: '#fff', zIndex: 10 }}>
              <div>
                <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 8 }}>
                  {editingProperty ? '✏️ Edit Property' : 'Add New Property'}
                  {editingProperty && (
                    <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 4, backgroundColor: editingProperty.purpose === 'For Rent' ? '#f3e8ff' : '#eff6ff', color: editingProperty.purpose === 'For Rent' ? '#7e22ce' : '#1d4ed8', border: `1px solid ${editingProperty.purpose === 'For Rent' ? '#d8b4fe' : '#bfdbfe'}` }}>
                      {editingProperty.purpose === 'For Rent' ? '🔑 Rent' : '🏠 Sale'}
                    </span>
                  )}
                  <InfoTooltip text="Add or edit listing details, photos, pricing, and private broker notes." />
                </h2>
                {editingProperty && (
                  <div style={{ fontSize: 12, color: '#64748b', marginTop: 3 }}>
                    Editing: <strong style={{ color: '#0f172a' }}>{editingProperty.title}</strong>
                  </div>
                )}
              </div>
              <button onClick={() => setShowModal(false)} style={{ background: 'none', border: 'none', fontSize: 24, color: '#94a3b8', cursor: 'pointer' }}>&times;</button>
            </div>
            
            <form onSubmit={handleSubmit} style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: 24 }}>
              
              {/* Public Listing URL Info Banner in Edit Mode */}
              {editingProperty && (() => {
                const listingToken = editingProperty.publicToken || editingProperty.id;
                const listingPath = `/p/${listingToken}`;
                return (
                  <div style={{ backgroundColor: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: 8, padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: 11.5, fontWeight: 700, color: '#0369a1', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span>🌐</span> Live Listing URL
                      </span>
                      <span style={{ fontSize: 11, fontWeight: 600, color: '#0284c7', backgroundColor: '#e0f2fe', padding: '2px 8px', borderRadius: 12 }}>
                        Public Showcase Link
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                      <span style={{ fontSize: 12.5, color: '#0284c7', fontWeight: 600, wordBreak: 'break-all', fontFamily: 'monospace' }}>
                        {typeof window !== 'undefined' ? `${window.location.origin}${listingPath}` : listingPath}
                      </span>
                      <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                        <button
                          type="button"
                          onClick={() => {
                            const url = `${window.location.origin}${listingPath}`;
                            navigator.clipboard.writeText(url);
                            handleCopyPitchLink(editingProperty.title);
                          }}
                          style={{ fontSize: 11.5, fontWeight: 700, padding: '4px 10px', borderRadius: 6, border: '1px solid #7dd3fc', backgroundColor: '#fff', color: '#0284c7', cursor: 'pointer' }}
                        >
                          📋 Copy Link
                        </button>
                        <a
                          href={listingPath}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ fontSize: 11.5, fontWeight: 700, padding: '4px 10px', borderRadius: 6, border: '1px solid #7dd3fc', backgroundColor: '#0284c7', color: '#fff', textDecoration: 'none', display: 'flex', alignItems: 'center' }}
                        >
                          View Live ↗
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })()}
              
              {/* Primary Status Field (First / Top Field) */}
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#334155', marginBottom: 6 }}>
                  Property Status *
                </label>
                <StatusSelect
                  value={formData.status}
                  onChange={(newStatus) => setFormData(prev => ({ ...prev, status: newStatus }))}
                  options={propertyStatuses}
                  placeholder="Select Property Status..."
                  variant="form"
                />
              </div>

              <div className="responsive-grid-2">
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 6 }}>Title / Project Name *</label>
                  <input required value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} style={{ width: '100%', padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8, fontSize: 14, outline: 'none' }} placeholder="e.g. Lodha Bellissimo" />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 6 }}>Price (₹) *</label>
                  <input required type="number" value={formData.price} onChange={e => setFormData({...formData, price: e.target.value})} style={{ width: '100%', padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8, fontSize: 14, outline: 'none' }} placeholder="e.g. 25000000" />
                </div>
              </div>

              <div className="responsive-grid-3">
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 6 }}>BHK</label>
                  <CustomSelect 
                    value={formData.bhk} 
                    onChange={val => setFormData({...formData, bhk: val})} 
                    options={bhkOptions} 
                    placeholder="Select BHK" 
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 6 }}>Type</label>
                  <CustomSelect 
                    value={formData.type} 
                    onChange={val => setFormData({...formData, type: val})} 
                    options={propertyTypes} 
                    placeholder="Select Type" 
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 6 }}>Purpose / Listing Type</label>
                  <CustomSelect 
                    value={formData.purpose} 
                    onChange={val => setFormData({...formData, purpose: val as any})} 
                    options={['For Sale', 'For Rent']} 
                    placeholder="Select Purpose" 
                  />
                </div>
              </div>

              <div className="responsive-grid-3">
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 6 }}>City</label>
                  <input value={formData.city} onChange={e => setFormData({...formData, city: e.target.value})} style={{ width: '100%', padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8, fontSize: 14, outline: 'none' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 6 }}>Locality</label>
                  <input value={formData.locality} onChange={e => setFormData({...formData, locality: e.target.value})} style={{ width: '100%', padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8, fontSize: 14, outline: 'none' }} placeholder="e.g. Bandra West" />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 6 }}>Carpet (SqFt)</label>
                  <input type="number" value={formData.carpetAreaSqFt} onChange={e => setFormData({...formData, carpetAreaSqFt: e.target.value})} style={{ width: '100%', padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8, fontSize: 14, outline: 'none' }} />
                </div>
              </div>

              {/* Property Specs, Construction Stage, Vastu & Parking Section */}
              <div style={{ padding: '16px', backgroundColor: '#f8fafc', borderRadius: 10, border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span>📋</span> Specifications, Vastu & Possession
                </div>

                <div className="responsive-grid-2">
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 6 }}>
                      Furnishing / Specs <InfoTooltip text="Configured in Settings > System Configuration" />
                    </label>
                    <CustomSelect 
                      value={formData.furnishing} 
                      onChange={val => setFormData({...formData, furnishing: val})} 
                      options={propertySpecs} 
                      placeholder="Select Furnishing" 
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 6 }}>
                      Construction Stage <InfoTooltip text="Ready to Move vs Under Construction status" />
                    </label>
                    <CustomSelect 
                      value={formData.possessionStatus} 
                      onChange={val => setFormData({...formData, possessionStatus: val})} 
                      options={constructionStages} 
                      placeholder="Select Construction Stage" 
                    />
                  </div>
                </div>

                <div className="responsive-grid-3">
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 6 }}>
                      Vastu & Orientation <InfoTooltip text="Entry/Balcony facing for Indian buyer matching" />
                    </label>
                    <CustomSelect 
                      value={formData.vastuFacing} 
                      onChange={val => setFormData({...formData, vastuFacing: val})} 
                      options={vastuOptions} 
                      placeholder="Select Vastu Facing" 
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 6 }}>
                      Parking Allocation <InfoTooltip text="Dedicated car parking bays allocation" />
                    </label>
                    <CustomSelect 
                      value={formData.parking} 
                      onChange={val => setFormData({...formData, parking: val})} 
                      options={parkingOptions} 
                      placeholder="Select Parking" 
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 6 }}>
                      Bathrooms
                    </label>
                    <input 
                      type="number" 
                      min="1" 
                      value={formData.bathrooms} 
                      onChange={e => setFormData({...formData, bathrooms: e.target.value})} 
                      style={{ width: '100%', padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8, fontSize: 14, outline: 'none' }} 
                      placeholder="e.g. 2"
                    />
                  </div>
                </div>

                {/* Indian Floor / Google Maps Pin & Rental Deposit/Renewal Fields */}
                <div className="responsive-grid-2" style={{ marginTop: 14 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 6 }}>
                      Floor / Wing Details
                    </label>
                    <input
                      type="text"
                      value={formData.floorInfo}
                      onChange={e => setFormData({...formData, floorInfo: e.target.value})}
                      style={{ width: '100%', padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8, fontSize: 14, outline: 'none' }}
                      placeholder="e.g. 14th Floor of 32 (Wing A)"
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 6 }}>
                      Google Maps Location Link
                    </label>
                    <input
                      type="url"
                      value={formData.mapsUrl}
                      onChange={e => setFormData({...formData, mapsUrl: e.target.value})}
                      style={{ width: '100%', padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8, fontSize: 14, outline: 'none' }}
                      placeholder="https://maps.google.com/?q=..."
                    />
                  </div>
                </div>

                {formData.purpose === 'For Rent' && (
                  <div className="responsive-grid-2" style={{ marginTop: 14, padding: 12, borderRadius: 8, backgroundColor: '#faf5ff', border: '1px solid #e9d5ff' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#6b21a8', marginBottom: 6 }}>
                        Security Deposit (₹)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={formData.securityDeposit}
                        onChange={e => setFormData({...formData, securityDeposit: e.target.value})}
                        style={{ width: '100%', padding: '10px 12px', border: '1px solid #d8b4fe', backgroundColor: '#fff', borderRadius: 8, fontSize: 14, outline: 'none' }}
                        placeholder="e.g. 300000"
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#6b21a8', marginBottom: 6 }}>
                        Current Lease Expiry / Renewal Date
                      </label>
                      <input
                        type="date"
                        value={formData.leaseExpiry}
                        onChange={e => setFormData({...formData, leaseExpiry: e.target.value})}
                        style={{ width: '100%', padding: '10px 12px', border: '1px solid #d8b4fe', backgroundColor: '#fff', borderRadius: 8, fontSize: 14, outline: 'none' }}
                      />
                    </div>
                  </div>
                )}
              </div>
              
              {/* Public Description */}
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#475569', marginBottom: 6 }}>Public Description <span style={{color: '#94a3b8', fontWeight: 500}}>(Visible to clients)</span></label>
                <textarea 
                  rows={3} 
                  value={formData.description} 
                  onChange={e => setFormData({...formData, description: e.target.value})} 
                  style={{ width: '100%', padding: '10px 12px', border: '1px solid var(--border)', borderRadius: 8, fontSize: 14, outline: 'none', resize: 'vertical' }} 
                  placeholder="e.g. North-facing 2BHK. Veg only, bachelors not allowed. Close to metro station."
                />
              </div>

              {/* Private Notes & Key Holder */}
              <div style={{ backgroundColor: '#fff7ed', padding: '16px', borderRadius: 8, border: '1px dashed #fdba74', display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#c2410c', marginBottom: 6 }}>🔒 Private Key Holder / Watchman Phone <span style={{color: '#fb923c', fontWeight: 500}}>(Never shown on public /p/ links)</span></label>
                  <input
                    type="text"
                    value={formData.keyHolderPhone}
                    onChange={e => setFormData({...formData, keyHolderPhone: e.target.value})}
                    style={{ width: '100%', padding: '9px 12px', border: '1px solid #fed7aa', backgroundColor: '#fff', borderRadius: 8, fontSize: 14, outline: 'none' }}
                    placeholder="e.g. Watchman Ramesh - +91 98200 11122"
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#c2410c', marginBottom: 6 }}>🔒 Private Broker Notes <span style={{color: '#fb923c', fontWeight: 500}}>(Only visible to you)</span></label>
                  <textarea 
                    rows={3} 
                    value={formData.privateNotes} 
                    onChange={e => setFormData({...formData, privateNotes: e.target.value})} 
                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #fed7aa', backgroundColor: '#fff', borderRadius: 8, fontSize: 14, outline: 'none', resize: 'vertical' }} 
                    placeholder="e.g. Owner Name: Mr. Sharma. Phone: +91 9876543210. Exact address: Flat 402, B-Wing, Lodha Complex. Key is with watchman."
                  />
                </div>
              </div>

              {/* Media Section */}
              <div style={{ border: '1px solid var(--border)', borderRadius: 8, padding: 16, backgroundColor: '#f8fafc' }}>
                <h3 style={{ fontSize: 14, fontWeight: 700, margin: '0 0 12px', color: '#0f172a' }}>Photos & Videos</h3>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 16 }}>
                  {/* Shared Tag Input */}
                  <div>
                    <input 
                      type="text" 
                      placeholder="Photo Tag (e.g. Living Room, Floor Plan, Exterior)" 
                      value={newMediaTag} 
                      onChange={e => setNewMediaTag(e.target.value)} 
                      style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 6, fontSize: 13, outline: 'none' }} 
                    />
                  </div>

                  {/* URL Input */}
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input 
                      type="url" 
                      placeholder="Paste Image/Video URL..." 
                      value={newMediaUrl} 
                      onChange={e => setNewMediaUrl(e.target.value)} 
                      style={{ flex: 1, padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 6, fontSize: 13, outline: 'none' }} 
                    />
                    <button type="button" onClick={handleAddMediaUrl} style={{ padding: '8px 16px', backgroundColor: '#0f172a', color: '#fff', border: 'none', borderRadius: 6, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                      Add URL
                    </button>
                  </div>
                  
                  <div style={{ textAlign: 'center', fontSize: 12, color: '#94a3b8', fontWeight: 600 }}>OR</div>

                  {/* File Upload */}
                  <label style={{ width: '100%', padding: '8px 16px', backgroundColor: 'var(--primary)', color: '#fff', borderRadius: 6, fontSize: 13, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    + Upload File from Device
                    <input 
                      type="file" 
                      accept="image/*,video/*" 
                      onChange={handleFileUpload}
                      style={{ display: 'none' }} 
                    />
                  </label>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {mediaItems.map((m, i) => (
                    <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: 12, backgroundColor: '#fff', padding: '8px', borderRadius: 6, border: '1px solid var(--border)' }}>
                      {m.url.includes('video') || m.url.endsWith('.mp4') ? (
                        <div style={{ width: 40, height: 40, borderRadius: 4, backgroundColor: '#e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>🎥</div>
                      ) : (
                        <img src={m.url} alt={m.tag} style={{ width: 40, height: 40, borderRadius: 4, objectFit: 'cover' }} onError={e => (e.currentTarget.src = 'https://via.placeholder.com/40')} />
                      )}
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 13, fontWeight: 600, color: '#0f172a' }}>{m.tag}</div>
                        <div style={{ fontSize: 11, color: '#64748b' }}>{m.isCover ? 'Cover Image' : `Media ${i+1}`}</div>
                      </div>
                      <button type="button" onClick={() => handleRemoveMedia(m.id)} style={{ padding: 4, color: '#ef4444', background: 'none', border: 'none', cursor: 'pointer', fontSize: 18 }}>
                        &times;
                      </button>
                    </div>
                  ))}
                  {mediaItems.length === 0 && (
                    <div style={{ fontSize: 13, color: '#94a3b8', textAlign: 'center', padding: '12px 0' }}>No files uploaded yet.</div>
                  )}
                </div>
              </div>

              <div className="form-sticky-footer" style={{ position: 'sticky', bottom: 0, backgroundColor: '#fff', padding: '14px 20px max(20px, env(safe-area-inset-bottom, 20px))', borderTop: '1px solid var(--border)', zIndex: 40, boxShadow: '0 -4px 16px rgba(0,0,0,0.08)', margin: 'auto -24px -24px -24px', display: 'flex', gap: 10, alignItems: 'center' }}>
                {editingProperty && (
                  <button 
                    type="button" 
                    onClick={() => setDeletingProperty(editingProperty)} 
                    style={{ padding: '12px 16px', backgroundColor: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca', borderRadius: 8, fontSize: 13.5, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}
                    title="Delete this listing"
                  >
                    <span>🗑️</span> Delete
                  </button>
                )}
                <button type="button" onClick={() => setShowModal(false)} style={{ flex: 1, padding: '12px', backgroundColor: '#f1f5f9', color: '#475569', border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>
                  Cancel
                </button>
                <button type="submit" disabled={isSubmitting} style={{ flex: 2, padding: '12px', backgroundColor: 'var(--primary)', color: '#fff', border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 700, cursor: 'pointer' }}>
                  {isSubmitting ? 'Saving...' : (editingProperty ? 'Update Property' : 'Save Property')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="dashboard-page-container animate-enter">
        <div className="responsive-header">
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', margin: 0, letterSpacing: '-0.5px', display: 'flex', alignItems: 'center' }}>
            Properties <InfoTooltip text="Your central property catalog. View listings, expand for full descriptions, or share WhatsApp cards." />
          </h1>
          <p style={{ color: '#64748b', margin: '4px 0 0', fontSize: 13.5, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span>{data.length} properties total</span>
            <span>•</span>
            <span style={{ fontWeight: 700, color: '#0f172a' }}>{filteredData.length} shown</span>
            {(purposeFilter !== 'All' || filter !== 'All' || search) && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: 12, color: 'var(--primary-text, var(--primary, #059669))', backgroundColor: 'var(--primary-light, #ecfdf5)', border: '1px solid rgba(var(--primary-rgb, 5, 150, 105), 0.25)', padding: '1px 8px', borderRadius: 10, fontWeight: 600 }}>
                  Filtered: {[
                    purposeFilter !== 'All' ? (purposeFilter === 'Buy' ? 'For Sale' : 'For Rent') : null,
                    filter !== 'All' ? filter : null,
                    search ? `"${search}"` : null
                  ].filter(Boolean).join(' + ')}
                </span>
                <button
                  type="button"
                  onClick={() => { setPurposeFilter('All'); setFilter('All'); setSearch(''); }}
                  style={{ background: 'none', border: 'none', color: '#dc2626', fontSize: 12, fontWeight: 600, cursor: 'pointer', padding: 0, textDecoration: 'underline' }}
                >
                  Clear filters
                </button>
              </span>
            )}
          </p>
        </div>
        <div className="responsive-header-action-row">
          {/* View Mode Switcher: List Table vs Grid Cards */}
          <div className="segmented-view-control">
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
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              style={{
                padding: '6px 14px',
                borderRadius: '7px',
                border: 'none',
                fontSize: '12.5px',
                fontWeight: viewMode === 'grid' ? 700 : 500,
                backgroundColor: viewMode === 'grid' ? 'var(--primary)' : 'transparent',
                color: viewMode === 'grid' ? '#ffffff' : '#64748b',
                boxShadow: viewMode === 'grid' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 5
              }}
            >
              <BuildingIcon size={14} color="currentColor" />
              <span>Cards View</span>
            </button>
          </div>

          <button 
            onClick={handleOpenAdd}
            style={{
            backgroundColor: 'var(--primary)', color: '#fff', border: 'none', borderRadius: 9, padding: '10px 18px',
            fontSize: 13.5, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 7,
            boxShadow: '0 4px 12px rgba(var(--primary-rgb), 0.25)', transition: 'all 0.15s ease',
          }}
          onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'var(--primary-dark)')}
          onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'var(--primary)')}
          >
            <PlusIcon size={16} color="#fff" strokeWidth={2.5} />
            <span>Add Property</span>
          </button>
        </div>
      </div>

      {/* Unified Compact Filter Bar Card */}
      <div className="unified-filter-card">
        {/* Row 1: Segmented Listing Type Switch + Search + Sort */}
        <div className="unified-filter-row-top">
          <FilterTabs
            variant="segmented"
            size="sm"
            tabs={[
              { id: 'All', label: 'All Properties', count: purposeCounts.all, icon: <BuildingIcon size={13} /> },
              { id: 'Buy', label: 'For Sale', count: purposeCounts.buy, icon: <HomeIcon size={13} /> },
              { id: 'Rent', label: 'For Rent', count: purposeCounts.rent, icon: <KeyIcon size={13} /> }
            ]}
            activeTab={purposeFilter}
            onChange={(tabId) => setPurposeFilter(tabId as any)}
          />

          <div className="unified-filter-controls">
            <SearchBar 
              value={search}
              onChange={setSearch}
              placeholder="Search title, location, BHK..."
              maxWidth={240}
            />

            <CustomSelect
              value={sortBy}
              onChange={setSortBy}
              variant="filter"
              size="sm"
              align="right"
              options={[
                { value: 'newest', label: 'Sort: Newest Added' },
                { value: 'oldest', label: 'Sort: Oldest Added' },
                { value: 'price_desc', label: 'Price: High to Low' },
                { value: 'price_asc', label: 'Price: Low to High' },
                { value: 'title_asc', label: 'Title (A → Z)' },
                { value: 'area_desc', label: 'Area: Largest First' }
              ]}
            />
          </div>
        </div>

        {/* Row 2: Status Filter Pills in a Compact Horizontal Strip */}
        <div className="unified-filter-row-bottom">
          <FilterTabs
            label="Status:"
            size="sm"
            useStatusColors={true}
            tabs={[
              { id: 'All', label: 'All Statuses', count: statusCounts.all },
              ...propertyStatuses.map(st => ({
                id: st,
                label: st,
                count: statusCounts[st] ?? 0
              }))
            ]}
            activeTab={filter}
            onChange={(tabId) => setFilter(tabId)}
          />
        </div>
      </div>

      {/* Property Display: Expandable List View vs Card Grid */}
      {viewMode === 'list' ? (
        <>
          {/* Mobile Format Switcher (Compact List vs Full Swipe Table) */}
          <div className="mobile-list-selector" style={{ marginBottom: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#f8fafc', padding: '6px 12px', borderRadius: 10, border: '1px solid #e2e8f0', width: '100%' }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: '#475569' }}>
                List Format:
              </span>
              <div style={{ display: 'inline-flex', backgroundColor: '#e2e8f0', padding: 2, borderRadius: 8, gap: 2 }}>
                <button
                  type="button"
                  onClick={() => setMobileListFormat('compact')}
                  style={{
                    padding: '4px 10px',
                    borderRadius: 6,
                    border: 'none',
                    fontSize: 11.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                    backgroundColor: mobileListFormat === 'compact' ? '#ffffff' : 'transparent',
                    color: mobileListFormat === 'compact' ? '#0f172a' : '#64748b',
                    boxShadow: mobileListFormat === 'compact' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
                  }}
                >
                  Compact Rows
                </button>
                <button
                  type="button"
                  onClick={() => setMobileListFormat('table')}
                  style={{
                    padding: '4px 10px',
                    borderRadius: 6,
                    border: 'none',
                    fontSize: 11.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                    backgroundColor: mobileListFormat === 'table' ? '#ffffff' : 'transparent',
                    color: mobileListFormat === 'table' ? '#0f172a' : '#64748b',
                    boxShadow: mobileListFormat === 'table' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
                  }}
                >
                  Full Table (Swipe)
                </button>
              </div>
            </div>
          </div>

          <div
            className={mobileListFormat === 'table' ? 'responsive-touch-table-active' : 'desktop-only-table'}
            style={{ backgroundColor: '#ffffff', borderRadius: 12, border: '1px solid var(--border)', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}
          >
            {mobileListFormat === 'table' && (
              <div className="mobile-list-selector" style={{ padding: '8px 14px', backgroundColor: '#f0fdf4', borderBottom: '1px solid #bbf7d0', fontSize: 11.5, color: '#166534', fontWeight: 600 }}>
                👉 Swipe horizontally across the table to inspect all property columns.
              </div>
            )}
            <div className="responsive-table-scroll touch-scroll-container" style={{ width: '100%' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: 700 }}>
              <thead>
                <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid var(--border)' }}>
                  <th style={{ padding: '12px 18px', fontSize: 12, fontWeight: 700, color: '#475569', textTransform: 'uppercase' }}>Property</th>
                  <th style={{ padding: '12px 18px', fontSize: 12, fontWeight: 700, color: '#475569', textTransform: 'uppercase' }}>Type & Specs</th>
                  <th style={{ padding: '12px 18px', fontSize: 12, fontWeight: 700, color: '#475569', textTransform: 'uppercase' }}>Location</th>
                  <th style={{ padding: '12px 18px', fontSize: 12, fontWeight: 700, color: '#475569', textTransform: 'uppercase' }}>Price</th>
                  <th style={{ padding: '12px 18px', fontSize: 12, fontWeight: 700, color: '#475569', textTransform: 'uppercase' }}>Status</th>
                  <th style={{ padding: '12px 18px', fontSize: 12, fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.05em', textAlign: 'left' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedProperties.map((prop, idx) => {
                  const isExpanded = !!expandedPropertyIds[prop.id];
                  const sc = getStatusColorStyle(prop.status);
                  const isRent = isPropertyRent(prop);
                  return (
                    <React.Fragment key={prop.id}>
                      <tr 
                        onClick={() => setExpandedPropertyIds(prev => ({ ...prev, [prop.id]: !prev[prop.id] }))}
                        style={{ 
                          borderBottom: isExpanded ? 'none' : '1px solid var(--border)', 
                          backgroundColor: idx % 2 === 0 ? '#ffffff' : '#fafafa',
                          cursor: 'pointer',
                          transition: 'background-color 0.15s ease'
                        }}
                        onMouseEnter={e => (e.currentTarget.style.backgroundColor = '#f1f5f9')}
                        onMouseLeave={e => (e.currentTarget.style.backgroundColor = idx % 2 === 0 ? '#ffffff' : '#fafafa')}
                      >
                        <td style={{ padding: '14px 18px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <div style={{ width: 44, height: 44, borderRadius: 8, backgroundColor: '#e2e8f0', overflow: 'hidden', flexShrink: 0 }}>
                              {prop.media && prop.media[0]?.url ? (
                                <img src={prop.media[0].url} alt={prop.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={e => (e.currentTarget.src = 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=100')} />
                              ) : (
                                <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>🏢</div>
                              )}
                            </div>
                            <div>
                              <div style={{ fontWeight: 700, color: '#090d16', fontSize: 14 }}>{prop.title}</div>
                              <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 2 }}>
                                <span style={{ fontSize: 11, fontWeight: 700, padding: '1px 6px', borderRadius: 4, backgroundColor: isRent ? '#f3e8ff' : '#eff6ff', color: isRent ? '#7e22ce' : '#1d4ed8' }}>
                                  {isRent ? 'Rent' : 'Sale'}
                                </span>
                                {prop.bhk && <span style={{ fontSize: 12, color: '#475569', fontWeight: 600 }}>{prop.bhk}</span>}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td style={{ padding: '14px 18px' }}>
                          <div style={{ fontWeight: 600, color: '#1e293b', fontSize: 13 }}>{prop.type || 'Apartment'}</div>
                          <div style={{ fontSize: 12, color: '#64748b' }}>
                            {prop.carpetAreaSqFt ? `${prop.carpetAreaSqFt} sq.ft.` : (prop.furnishing || 'Specs TBA')}
                          </div>
                        </td>

                        <td style={{ padding: '14px 18px' }}>
                          <div style={{ fontWeight: 600, color: '#1e293b', fontSize: 13 }}>{prop.locality || prop.city || 'Prime Location'}</div>
                          {prop.locality && prop.city && <div style={{ fontSize: 11.5, color: '#64748b' }}>{prop.city}</div>}
                        </td>

                        <td style={{ padding: '14px 18px', whiteSpace: 'nowrap' }}>
                          <div style={{ fontWeight: 800, color: 'var(--primary)', fontSize: 14.5 }}>
                            {formatINR(prop.price)}{isRent ? <span style={{ fontSize: 11, fontWeight: 500, color: '#64748b' }}> / mo</span> : ''}
                          </div>
                        </td>

                        <td style={{ padding: '14px 18px' }} onClick={e => e.stopPropagation()}>
                          <StatusSelect
                            value={prop.status}
                            onChange={(newStatus) => handleStatusChange(prop.id, newStatus)}
                            options={propertyStatuses}
                            variant="pill"
                          />
                        </td>

                        <td style={{ padding: '14px 18px', textAlign: 'left' }} onClick={e => e.stopPropagation()}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-start', gap: 5 }}>
                            <button
                              type="button"
                              onClick={() => {
                                const msg = generatePropertyPitchWhatsApp(prop as any);
                                openWhatsApp(msg);
                              }}
                              title="Send WhatsApp Pitch"
                              style={{ width: 32, height: 32, borderRadius: 7, border: '1px solid #bbf7d0', backgroundColor: '#f0fdf4', color: '#059669', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                            >
                              <WhatsAppIcon size={14} color="#059669" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setHistoryProperty(prop)}
                              title="View Property Event History"
                              style={{ width: 32, height: 32, borderRadius: 7, border: '1px solid #e2e8f0', backgroundColor: '#f8fafc', color: '#475569', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                            >
                              <ClockIcon size={14} color="#475569" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(prop)}
                              title="Edit Property"
                              style={{ width: 32, height: 32, borderRadius: 7, border: '1px solid #e2e8f0', backgroundColor: '#ffffff', color: '#475569', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                            >
                              <EditIcon size={14} color="#475569" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingProperty(prop)}
                              title="Delete Property"
                              style={{ width: 32, height: 32, borderRadius: 7, border: '1px solid #fecdd3', backgroundColor: '#fff1f2', color: '#dc2626', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                            >
                              <TrashIcon size={14} color="#dc2626" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setExpandedPropertyIds(prev => ({ ...prev, [prop.id]: !prev[prop.id] }))}
                              title={isExpanded ? 'Collapse Details' : 'Expand Details'}
                              style={{
                                width: 32,
                                height: 32,
                                borderRadius: 7,
                                border: '1px solid #e2e8f0',
                                backgroundColor: isExpanded ? '#f1f5f9' : '#ffffff',
                                color: '#64748b',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                                transition: 'all 0.15s ease'
                              }}
                            >
                              <ChevronDownIcon size={14} color="#64748b" style={{ transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s ease' }} />
                            </button>
                          </div>
                        </td>
                      </tr>

                      {/* Expandable collapse row with description & specs */}
                      {isExpanded && (
                        <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid var(--border)' }} onClick={e => e.stopPropagation()}>
                          <td colSpan={6} style={{ padding: '0 20px 20px 20px' }}>
                            <div style={{ backgroundColor: '#ffffff', borderRadius: 10, border: '1px solid #e2e8f0', padding: '16px 20px', marginTop: 6, display: 'flex', flexDirection: 'column', gap: 14 }}>
                              <div>
                                <div style={{ fontSize: 11.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: 6 }}>
                                  📝 Property Description
                                </div>
                                <div style={{ fontSize: 13.5, color: '#1e293b', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
                                  {prop.description || 'No detailed description provided by the agent.'}
                                </div>
                              </div>

                              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10, fontSize: 12.5 }}>
                                <div style={{ backgroundColor: '#f8fafc', padding: '8px 12px', borderRadius: 6, border: '1px solid #e2e8f0' }}>
                                  <span style={{ color: '#64748b', fontSize: 11, fontWeight: 700, display: 'block' }}>Furnishing</span>
                                  <span style={{ fontWeight: 600, color: '#0f172a' }}>{prop.furnishing || 'Unspecified'}</span>
                                </div>
                                <div style={{ backgroundColor: '#f8fafc', padding: '8px 12px', borderRadius: 6, border: '1px solid #e2e8f0' }}>
                                  <span style={{ color: '#64748b', fontSize: 11, fontWeight: 700, display: 'block' }}>Possession</span>
                                  <span style={{ fontWeight: 600, color: '#0f172a' }}>{prop.possessionStatus || 'Ready to Move'}</span>
                                </div>
                                <div style={{ backgroundColor: '#f8fafc', padding: '8px 12px', borderRadius: 6, border: '1px solid #e2e8f0' }}>
                                  <span style={{ color: '#64748b', fontSize: 11, fontWeight: 700, display: 'block' }}>Vastu Facing</span>
                                  <span style={{ fontWeight: 600, color: '#0f172a' }}>{prop.vastuFacing || 'Not Applicable'}</span>
                                </div>
                                <div style={{ backgroundColor: '#f8fafc', padding: '8px 12px', borderRadius: 6, border: '1px solid #e2e8f0' }}>
                                  <span style={{ color: '#64748b', fontSize: 11, fontWeight: 700, display: 'block' }}>Parking</span>
                                  <span style={{ fontWeight: 600, color: '#0f172a' }}>{prop.parking || 'None'}</span>
                                </div>
                              </div>

                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#f1f5f9', padding: '8px 14px', borderRadius: 8, border: '1px solid #cbd5e1', flexWrap: 'wrap', gap: 8 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                                  <span style={{ fontWeight: 700, color: '#0f172a' }}>Brochure Showcase URL:</span>
                                  <a href={`/p/${prop.publicToken || prop.id}`} target="_blank" rel="noopener noreferrer" style={{ color: '#2563eb', fontWeight: 600 }}>
                                    {typeof window !== 'undefined' ? `${window.location.origin}/p/${prop.publicToken || prop.id}` : `/p/${prop.publicToken || prop.id}`}
                                  </a>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const url = `${window.location.origin}/p/${prop.publicToken || prop.id}`;
                                    navigator.clipboard.writeText(url);
                                    handleCopyPitchLink(prop.title);
                                  }}
                                  style={{ padding: '5px 12px', fontSize: 12, fontWeight: 700, backgroundColor: '#fff', border: '1px solid #cbd5e1', borderRadius: 6, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}
                                >
                                  <CopyIcon size={12} color="#0f172a" />
                                  <span>Copy Link</span>
                                </button>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* MOBILE COMPACT LIST VIEW FOR LIST MODE */}
        <div
          className="mobile-only-compact-list"
          style={{
            display: mobileListFormat === 'compact' ? undefined : 'none',
            marginBottom: 20
          }}
        >
          {paginatedProperties.map(prop => (
            <PropertyListItem 
              key={`m-list-prop-${prop.id}`} 
              prop={prop} 
              statusStyle={getStatusStyle(prop.status)} 
              priceFormatted={formatINR(prop.price)} 
              isExpanded={!!expandedPropertyIds[prop.id]}
              onToggleExpand={() => setExpandedPropertyIds(prev => ({ ...prev, [prop.id]: !prev[prop.id] }))}
              onCopyPitchLink={handleCopyPitchLink}
              onShare={setSharingProperty}
              onHistory={setHistoryProperty}
              onEdit={handleOpenEdit}
              onDelete={setDeletingProperty}
              onStatusChange={handleStatusChange}
              propertyStatuses={propertyStatuses}
            />
          ))}
        </div>
      </>
    ) : (
        <div className="properties-card-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))', gap: 24 }}>
          {paginatedProperties.map(prop => (
            <PropertyCardItem 
              key={prop.id} 
              prop={prop} 
              statusStyle={getStatusStyle(prop.status)} 
              priceFormatted={formatINR(prop.price)} 
              onCopyPitchLink={handleCopyPitchLink}
              onShare={setSharingProperty}
              onHistory={setHistoryProperty}
              onEdit={handleOpenEdit}
              onDelete={setDeletingProperty}
              onStatusChange={handleStatusChange}
              propertyStatuses={propertyStatuses}
            />
          ))}
        </div>
      )}

      {/* Pagination Bar */}
      {filteredData.length > 0 && (
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          totalItems={filteredData.length}
          pageSize={pageSize}
          pageSizeOptions={[8, 12, 16, 24, 48]}
          onPageSizeChange={(newSize) => {
            setPageSize(newSize);
            setCurrentPage(1);
          }}
          itemLabel="properties"
          style={{ marginTop: 24 }}
        />
      )}
      
      {/* Empty State */}
      {filteredData.length === 0 && (
        <EmptyState
          icon={<BuildingIcon size={32} color="#64748b" />}
          title="No properties found"
          description="Try switching listing type (Buy / Rent), adjusting filters, or clearing your search keywords."
          action={{
            label: "Clear All Filters",
            onClick: () => { setSearch(''); setFilter('All'); setPurposeFilter('All'); }
          }}
          secondaryAction={{
            label: "+ Add Property",
            onClick: handleOpenAdd
          }}
        />
      )}
      </div>

      {/* Share Modal with Meesho/Flipkart Flyer Generator */}
      {sharingProperty && (
        <ShareModal
          isOpen={!!sharingProperty}
          onClose={() => setSharingProperty(null)}
          property={sharingProperty}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deletingProperty && (
        <ConfirmModal
          isOpen={!!deletingProperty}
          title="Delete Property Listing?"
          message={
            <div>
              Are you sure you want to permanently delete <strong>{deletingProperty.title}</strong>?
              <div style={{ marginTop: 8, fontSize: 12.5, color: '#64748b' }}>
                This listing will be removed from your catalog and any active client pitch links will no longer be accessible.
              </div>
            </div>
          }
          confirmText="Yes, Delete Listing"
          cancelText="Cancel"
          danger
          isLoading={isDeleting}
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeletingProperty(null)}
        />
      )}

      {/* Record Event History Drawer */}
      {historyProperty && (
        <RecordHistoryDrawer
          isOpen={!!historyProperty}
          onClose={() => setHistoryProperty(null)}
          entityType="Property"
          entityId={historyProperty.id}
          entityTitle={historyProperty.title}
        />
      )}

      {toast && <Toast toast={toast} onClose={() => setToast(null)} />}
    </>
  );
}

