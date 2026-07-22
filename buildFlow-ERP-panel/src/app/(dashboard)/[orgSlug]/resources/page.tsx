'use client';

import { useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';

export default function RootResourcesPage() {
  const router = useRouter();
  const params = useParams();
  const slug = params.orgSlug as string || 'buildco';

  useEffect(() => {
    router.replace(`/${slug}/resources/assets`);
  }, [slug, router]);

  return (
    <div className="flex items-center justify-center min-h-[400px]">
      <div className="text-xs font-bold text-muted-foreground animate-pulse">
        Loading Resources Registry...
      </div>
    </div>
  );
}
