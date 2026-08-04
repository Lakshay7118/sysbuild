'use client';

import { useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';

export default function RootProcurementPage() {
  const router = useRouter();
  const params = useParams();
  const slug = params.orgSlug as string || 'buildco';

  useEffect(() => {
    router.replace(`/${slug}/procurement/purchase-requests`);
  }, [slug, router]);

  return (
    <div className="flex items-center justify-center min-h-[400px]">
      <div className="text-xs font-bold text-muted-foreground animate-pulse">
        Loading Procurement Registry...
      </div>
    </div>
  );
}
