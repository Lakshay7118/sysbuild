'use client';

import { useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';

export default function RootFinancePage() {
  const router = useRouter();
  const params = useParams();
  const slug = params.orgSlug as string || 'buildco';

  useEffect(() => {
    router.replace(`/${slug}/finance/billing`);
  }, [slug, router]);

  return (
    <div className="flex items-center justify-center min-h-[400px]">
      <div className="text-xs font-bold text-muted-foreground animate-pulse">
        Loading Finance Desks...
      </div>
    </div>
  );
}
