'use client';

import { useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';

export default function RootAdminPage() {
  const router = useRouter();
  const params = useParams();
  const slug = params.orgSlug as string || 'buildco';

  useEffect(() => {
    router.replace(`/${slug}/administration/notifications`);
  }, [slug, router]);

  return (
    <div className="flex items-center justify-center min-h-[400px]">
      <div className="text-xs font-bold text-muted-foreground animate-pulse">
        Loading Administration Panel...
      </div>
    </div>
  );
}
