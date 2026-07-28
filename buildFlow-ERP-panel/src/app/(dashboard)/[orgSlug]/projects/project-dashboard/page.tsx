'use client';

import { useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';

export default function ProjectDashboardPage() {
  const router = useRouter();
  const params = useParams();
  const slug = (params.orgSlug as string) || 'buildco';

  useEffect(() => {
    router.replace(`/${slug}/projects/all-projects`);
  }, [slug, router]);

  return (
    <div className="flex items-center justify-center min-h-[400px]">
      <div className="text-xs font-bold text-slate-400 animate-pulse">Loading All Projects Workspace...</div>
    </div>
  );
}
