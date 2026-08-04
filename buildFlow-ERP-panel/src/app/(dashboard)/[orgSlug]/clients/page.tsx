'use client';

import { useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';

export default function ClientsPage() {
  const params = useParams();
  const router = useRouter();
  const orgSlug = params.orgSlug as string;

  useEffect(() => {
    router.replace(`/${orgSlug}/crm/clients`);
  }, [orgSlug, router]);

  return <div className="p-10 text-center text-xs text-muted-foreground">Opening CRM clients...</div>;
}
