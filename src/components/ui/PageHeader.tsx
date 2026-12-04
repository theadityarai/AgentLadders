import React from 'react';
import { Breadcrumbs, BreadcrumbItem } from '@/components/ui/Breadcrumbs';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  showBreadcrumbs?: boolean;
  customBreadcrumbs?: BreadcrumbItem[];
}

export function PageHeader({ 
  title, 
  subtitle, 
  actions, 
  showBreadcrumbs = false,
  customBreadcrumbs 
}: PageHeaderProps) {
  return (
    <div className="responsive-page-header">
      <div style={{ flex: '1 1 auto', minWidth: 0 }}>
        {showBreadcrumbs && (
          <div style={{ marginBottom: '8px' }}>
            <Breadcrumbs items={customBreadcrumbs} />
          </div>
        )}
        <h1 style={{ fontSize: 'clamp(22px, 4.5vw, 24px)', fontWeight: 800, color: '#0f172a', margin: 0, letterSpacing: '-0.5px', lineHeight: 1.25 }}>{title}</h1>
        {subtitle && <p style={{ fontSize: '13.5px', color: '#64748b', lineHeight: 1.45, margin: '4px 0 0' }}>{subtitle}</p>}
      </div>
      {actions && (
        <div className="responsive-header-actions" style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          {actions}
        </div>
      )}
    </div>
  );
}
