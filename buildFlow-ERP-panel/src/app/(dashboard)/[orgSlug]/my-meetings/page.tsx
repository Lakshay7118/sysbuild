'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { authFetch } from '@/lib/auth-fetch';
import {
  AlertCircle,
  Calendar,
  CheckCircle,
  Clock,
  Copy,
  ExternalLink,
  MessageCircle,
  RefreshCw,
  Search,
  Users,
  Video,
} from 'lucide-react';

interface Meeting {
  id: string;
  subject: string;
  description: string;
  meetLink: string;
  members: string[];
  dueDate: string;
  status: string;
}

function parseMeetingDescription(rawDescription?: string) {
  const raw = rawDescription || '';
  let description = '';
  let meetLink = '';
  let members: string[] = [];

  if (
    raw.includes('Meeting Description:') ||
    raw.includes('Client Contact:') ||
    raw.includes('Meeting Link:') ||
    raw.includes('Google Meet:') ||
    raw.includes('Members:')
  ) {
    raw.split('|').map((part) => part.trim()).forEach((part) => {
      if (part.startsWith('Meeting Description:')) description = part.replace('Meeting Description:', '').trim();
      if (part.startsWith('Client Contact:') && !description) description = part.replace('Client Contact:', '').trim();
      if (part.startsWith('Meeting Link:')) meetLink = part.replace('Meeting Link:', '').trim();
      if (part.startsWith('Google Meet:')) meetLink = part.replace('Google Meet:', '').trim();
      if (part.startsWith('Members:')) {
        members = part.replace('Members:', '').split(',').map((member) => member.trim()).filter(Boolean);
      }
    });
  } else {
    description = raw;
  }

  return { description, meetLink, members };
}

function statusClass(status: string) {
  const normalized = status.toUpperCase();
  if (normalized === 'COMPLETED') return 'border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300';
  if (normalized === 'IN_PROGRESS') return 'border-blue-500/20 bg-blue-500/10 text-blue-700 dark:text-blue-300';
  return 'border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-300';
}

export default function MyMeetingsPage() {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const fetchMeetings = async () => {
    try {
      setLoading(true);
      setError('');

      const response = await authFetch('/api/crm/my-meetings', { cache: 'no-store' });
      const payload = await response.json().catch(() => null);
      if (!response.ok || payload?.success === false) {
        throw new Error(payload?.error?.message || 'Unable to load your meetings');
      }

      const mapped = (Array.isArray(payload?.data) ? payload.data : []).map((item: any) => {
        const parsed = parseMeetingDescription(item.description);
        return {
          id: item.id,
          subject: item.subject || 'Video Meeting',
          description: parsed.description,
          meetLink: item.meetLink || parsed.meetLink,
          members: Array.isArray(item.members) ? item.members : parsed.members,
          dueDate: item.dueDate ? new Date(item.dueDate).toISOString() : new Date().toISOString(),
          status: item.status || 'SCHEDULED',
        };
      });

      setMeetings(mapped);
    } catch (err: any) {
      setError(err?.message || 'Unable to load your meetings');
      setMeetings([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMeetings();
  }, []);

  const filteredMeetings = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return meetings;
    return meetings.filter((meeting) => (
      meeting.subject.toLowerCase().includes(term) ||
      meeting.description.toLowerCase().includes(term) ||
      meeting.members.some((member) => member.toLowerCase().includes(term))
    ));
  }, [meetings, search]);

  const upcomingCount = meetings.filter((meeting) => new Date(meeting.dueDate).getTime() >= Date.now()).length;

  const copyToClipboard = async (link: string) => {
    await navigator.clipboard.writeText(link);
    alert('Meeting link copied');
  };

  const shareOnWhatsApp = (meeting: Meeting) => {
    const when = new Date(meeting.dueDate).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
    const message = [
      `Meeting: ${meeting.subject}`,
      meeting.description ? `About: ${meeting.description}` : '',
      `Time: ${when}`,
      meeting.meetLink ? `Join link: ${meeting.meetLink}` : '',
    ].filter(Boolean).join('\n');

    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-6 text-left">
      <PageHeader
        title="My Meetings"
        description="Your invited video meetings from this workspace."
        actions={
          <button
            onClick={fetchMeetings}
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs font-bold text-foreground hover:bg-secondary"
          >
            <RefreshCw className={loading ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} />
            Refresh
          </button>
        }
      />

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-500/25 bg-red-500/10 p-3 text-xs font-semibold text-red-600">
          <AlertCircle className="h-4 w-4" />
          {error}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-border bg-card p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
            <Video className="h-4 w-4 text-primary" />
            Invited Meetings
          </div>
          <div className="mt-2 text-2xl font-black text-foreground">{meetings.length}</div>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
            <Calendar className="h-4 w-4 text-primary" />
            Upcoming
          </div>
          <div className="mt-2 text-2xl font-black text-foreground">{upcomingCount}</div>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
            <CheckCircle className="h-4 w-4 text-primary" />
            Ready To Join
          </div>
          <div className="mt-2 text-2xl font-black text-foreground">{meetings.filter((meeting) => Boolean(meeting.meetLink)).length}</div>
        </div>
      </div>

      <div className="flex items-center rounded-lg border border-border bg-card px-3 py-2">
        <Search className="mr-2 h-4 w-4 text-muted-foreground" />
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search meetings"
          className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
        />
      </div>

      {loading ? (
        <div className="rounded-lg border border-border bg-card p-10 text-center text-xs font-semibold text-muted-foreground">
          Loading meetings...
        </div>
      ) : filteredMeetings.length === 0 ? (
        <div className="rounded-lg border border-border bg-card p-10 text-center text-xs font-semibold text-muted-foreground">
          No invited meetings found.
        </div>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {filteredMeetings.map((meeting) => {
            const meetingDate = new Date(meeting.dueDate);
            return (
              <div key={meeting.id} className="rounded-lg border border-border bg-card p-5 shadow-sm">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded border border-primary/20 bg-primary/10 px-2 py-1 text-[10px] font-bold uppercase text-primary">
                        <Video className="h-3 w-3" />
                        Video Meeting
                      </span>
                      <span className={`inline-flex rounded border px-2 py-1 text-[10px] font-bold uppercase ${statusClass(meeting.status)}`}>
                        {meeting.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <h2 className="mt-3 text-lg font-black text-foreground">{meeting.subject}</h2>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">
                      {meeting.description || 'No description added'}
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
                  <div className="flex items-center gap-2 rounded-md border border-border bg-background p-3 text-foreground">
                    <Calendar className="h-4 w-4 text-primary" />
                    {meetingDate.toLocaleDateString([], { dateStyle: 'medium' })}
                  </div>
                  <div className="flex items-center gap-2 rounded-md border border-border bg-background p-3 text-foreground">
                    <Clock className="h-4 w-4 text-primary" />
                    {meetingDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>

                {meeting.members.length > 0 && (
                  <div className="mt-4 rounded-md border border-border bg-background p-3">
                    <div className="mb-2 flex items-center gap-2 text-xs font-bold text-foreground">
                      <Users className="h-4 w-4 text-primary" />
                      Participants
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {meeting.members.slice(0, 5).map((member) => (
                        <span key={member} className="rounded border border-border bg-card px-2 py-1 text-[10px] font-semibold text-muted-foreground">
                          {member}
                        </span>
                      ))}
                      {meeting.members.length > 5 && (
                        <span className="rounded border border-border bg-card px-2 py-1 text-[10px] font-semibold text-muted-foreground">
                          +{meeting.members.length - 5} more
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {meeting.meetLink && (
                  <div className="mt-4 flex flex-col gap-2 rounded-md border border-border bg-background p-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="truncate text-xs font-semibold text-primary">{meeting.meetLink}</div>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        onClick={() => copyToClipboard(meeting.meetLink)}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border bg-card text-foreground hover:bg-secondary"
                        title="Copy link"
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => shareOnWhatsApp(meeting)}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-emerald-500/25 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-300"
                        title="Share on WhatsApp"
                      >
                        <MessageCircle className="h-4 w-4" />
                      </button>
                      <a
                        href={meeting.meetLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-md bg-[#0F4C81] px-3 py-2 text-xs font-bold text-white hover:bg-[#0C3B65]"
                      >
                        <ExternalLink className="h-4 w-4" />
                        Join
                      </a>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
