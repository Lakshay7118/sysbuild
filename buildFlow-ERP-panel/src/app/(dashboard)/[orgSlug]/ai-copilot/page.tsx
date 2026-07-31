import { redirect } from 'next/navigation';

export default async function AiCopilotRedirectPage({ params }: { params: Promise<{ orgSlug: string }> }) {
  const { orgSlug } = await params;
  redirect(`/${orgSlug}/dashboard/ai-copilot`);
}
