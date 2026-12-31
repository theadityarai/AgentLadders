'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function DesignLabRedirect() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/dashboard');
  }, [router]);

  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', color: '#64748b', fontSize: 14 }}>
      Redirecting to Workspace...
    </div>
  );
}
