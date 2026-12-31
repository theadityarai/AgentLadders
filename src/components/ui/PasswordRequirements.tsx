'use client';

import React from 'react';
import { getPasswordRuleChecks } from '@/lib/password-rules';

interface PasswordRequirementsProps {
  password: string;
  confirmPassword?: string;
}

export function PasswordRequirements({ password, confirmPassword }: PasswordRequirementsProps) {
  const rules = getPasswordRuleChecks(password);
  const items = [
    { ok: rules.minLength, label: 'Minimum 8 characters' },
    { ok: rules.hasUppercase, label: '1 Capital letter (A-Z)' },
    { ok: rules.hasLowercase, label: '1 Small letter (a-z)' },
    { ok: rules.hasNumber, label: '1 Number (0-9)' },
    { ok: rules.hasSpecialChar, label: '1 Special character (@, #, !, $...)' },
  ];

  const showMatch = confirmPassword !== undefined && confirmPassword.length > 0;
  const passwordsMatch = Boolean(password && confirmPassword && password === confirmPassword);

  return (
    <div style={{
      marginTop: 8,
      padding: '10px 12px',
      borderRadius: 8,
      backgroundColor: '#f8fafc',
      border: '1px solid #e2e8f0',
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))',
      gap: '6px 10px',
      fontSize: 11.5,
    }}>
      {items.map((item, i) => (
        <div
          key={i}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            color: item.ok ? '#059669' : '#64748b',
            fontWeight: item.ok ? 700 : 500,
          }}
        >
          <span style={{ fontSize: 12 }}>{item.ok ? '✓' : '○'}</span>
          <span>{item.label}</span>
        </div>
      ))}
      {showMatch && (
        <div
          style={{
            gridColumn: '1 / -1',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            paddingTop: 4,
            borderTop: '1px dashed #e2e8f0',
            color: passwordsMatch ? '#059669' : '#dc2626',
            fontWeight: 700,
          }}
        >
          <span>{passwordsMatch ? '✓' : '✕'}</span>
          <span>{passwordsMatch ? 'Passwords match' : 'Passwords do not match'}</span>
        </div>
      )}
    </div>
  );
}
