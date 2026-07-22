'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { 
  Calendar, Clock, User, Plus, X, Video, Users, CheckCircle2, Clipboard
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface Meeting {
  id: string;
  title: string;
  dateTime: string;
  type: 'Site Visit' | 'Proposal Review' | 'Kickoff';
  participants: string[];
  agenda: string;
  minutes: string;
  meetLink: string;
}

export default function MeetingsPage() {
  const [meetings, setMeetings] = useState<Meeting[]>([
    {
      id: '1',
      title: 'Sydney Metro Proposal Audit',
      dateTime: '2026-07-17T14:00',
      type: 'Proposal Review',
      participants: ['Sarah Connor', 'John Oakridge', 'Dave Miller'],
      agenda: 'Review concrete supply markup adjustments and GST margins.',
      minutes: 'Agreed to reduce markup margins by 2.5% for high-volume Portland cement bags.',
      meetLink: 'https://meet.google.com/abc-defg-hij'
    },
    {
      id: '2',
      title: 'Apex Tower Phase 1 Excavation Pit Inspection',
      dateTime: '2026-07-20T10:30',
      type: 'Site Visit',
      participants: ['Dave Miller', 'James Carter', 'Vance Alex'],
      agenda: 'Verify pit pumping station safety clearance height.',
      minutes: '',
      meetLink: 'https://teams.microsoft.com/l/meetup-join/mock'
    }
  ]);

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [momModalOpen, setMomModalOpen] = useState(false);
  const [selectedMeeting, setSelectedMeeting] = useState<Meeting | null>(null);

  // New Meeting inputs
  const [title, setTitle] = useState('');
  const [dateTime, setDateTime] = useState('2026-07-17T15:00');
  const [type, setType] = useState<'Site Visit' | 'Proposal Review' | 'Kickoff'>('Proposal Review');
  const [agenda, setAgenda] = useState('');
  const [participantsList, setParticipantsList] = useState<string[]>(['Sarah Connor']);

  // MOM inputs
  const [momText, setMomText] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const newM: Meeting = {
      id: `meet_${Date.now()}`,
      title,
      dateTime,
      type,
      participants: participantsList,
      agenda,
      minutes: '',
      meetLink: 'https://meet.google.com/mock-meet-id'
    };
    setMeetings([newM, ...meetings]);
    setAddModalOpen(false);
  };

  const handleMomSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMeeting) return;
    setMeetings(prev => prev.map(m => m.id === selectedMeeting.id ? { ...m, minutes: momText } : m));
    setMomModalOpen(false);
  };

  const toggleParticipant = (name: string) => {
    setParticipantsList(prev => 
      prev.includes(name) ? prev.filter(n => n !== name) : [...prev, name]
    );
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Meetings Agenda & MOM Logs"
        description="Schedule site visits or virtual checkins, select attendees, and log Minutes of Meetings (MOM)."
        actions={
          <button 
            onClick={() => { setTitle(''); setAgenda(''); setParticipantsList(['Sarah Connor']); setAddModalOpen(true); }}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] transition-all shadow-md"
          >
            <Plus className="h-4 w-4" />
            <span>Schedule Meeting</span>
          </button>
        }
      />

      {/* Grid List */}
      <div className="grid gap-6 md:grid-cols-2">
        {meetings.map((m) => (
          <div key={m.id} className="p-5 rounded-xl border border-border bg-card shadow-sm flex flex-col space-y-4 hover:border-primary/20 transition-all">
            <div className="flex items-start justify-between border-b border-border pb-3">
              <div className="space-y-1">
                <h4 className="font-extrabold text-xs text-foreground uppercase tracking-wider">{m.title}</h4>
                <span className={cn(
                  "text-[8px] font-black px-1.5 py-0.5 rounded border uppercase mt-1 inline-block",
                  m.type === 'Site Visit' ? 'bg-amber-500/10 text-amber-600 border-amber-500/20' :
                  m.type === 'Proposal Review' ? 'bg-blue-500/10 text-blue-600 border-blue-500/20' :
                  'bg-purple-500/10 text-purple-600 border-purple-500/20'
                )}>{m.type}</span>
              </div>
              <span className="text-[9px] text-muted-foreground font-bold flex items-center gap-1 shrink-0">
                <Clock className="h-3.5 w-3.5" /> {m.dateTime.replace('T', ' ')}
              </span>
            </div>

            <div className="text-xs space-y-2 text-muted-foreground flex-1">
              <p className="leading-snug"><span className="font-bold text-foreground block mb-0.5">Agenda:</span> {m.agenda}</p>
              
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="font-bold text-foreground shrink-0 text-[10px] uppercase tracking-wide mr-1 flex items-center gap-1"><Users className="h-3.5 w-3.5" /> Attendees:</span>
                {m.participants.map((p, i) => (
                  <span key={i} className="text-[9px] font-semibold bg-secondary px-2 py-0.5 rounded border border-border">{p}</span>
                ))}
              </div>

              {m.minutes ? (
                <div className="p-3 bg-secondary/35 border border-border rounded-lg mt-2 text-[11px] leading-relaxed text-foreground">
                  <span className="font-bold text-primary block mb-1 flex items-center gap-1"><Clipboard className="h-3.5 w-3.5" /> Minutes of Meeting (MOM):</span>
                  {m.minutes}
                </div>
              ) : (
                <div className="p-3 bg-secondary/15 border border-dashed border-border rounded-lg text-center mt-2">
                  <span className="text-[10px] text-muted-foreground">MOM minutes not logged yet.</span>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-border/80 text-[10px] font-bold">
              <button 
                onClick={() => { setSelectedMeeting(m); setMomText(m.minutes); setMomModalOpen(true); }}
                className="px-3 py-1.5 rounded hover:bg-secondary text-primary transition-all border border-border"
              >
                Log MOM minutes
              </button>

              <a 
                href={m.meetLink} 
                target="_blank" 
                rel="noreferrer"
                className="flex items-center gap-1 px-3 py-1.5 rounded bg-primary text-primary-foreground hover:bg-primary/95 transition-all shadow-sm"
              >
                <Video className="h-3.5 w-3.5" /> Launch Video Call
              </a>
            </div>
          </div>
        ))}
      </div>

      {/* Schedule Meeting Modal */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-border bg-card">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider">Schedule Meeting</h3>
              <button onClick={() => setAddModalOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground"><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={handleAdd} className="p-5 space-y-4 text-left">
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Meeting Title</label>
                <input type="text" value={title} onChange={e => setTitle(e.target.value)} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Schedule Date/Time</label>
                  <input type="datetime-local" value={dateTime} onChange={e => setDateTime(e.target.value)} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Meeting Class</label>
                  <select value={type} onChange={e => setType(e.target.value as any)} className="w-full px-2 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none">
                    <option value="Proposal Review">Proposal Review</option>
                    <option value="Site Visit">Site Visit</option>
                    <option value="Kickoff">Kickoff</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Agenda scope</label>
                <textarea value={agenda} onChange={e => setAgenda(e.target.value)} required rows={2} className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
              </div>
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase block mb-1">Participants</label>
                <div className="flex flex-wrap gap-2.5">
                  {['Sarah Connor', 'Dave Miller', 'James Carter', 'John Oakridge', 'Vance Alex'].map((p) => {
                    const active = participantsList.includes(p);
                    return (
                      <button 
                        type="button" 
                        key={p} 
                        onClick={() => toggleParticipant(p)}
                        className={cn("px-2.5 py-1 text-[10px] font-bold rounded-lg border transition-all", active ? 'bg-primary/10 text-primary border-primary/20':'bg-background border-border text-muted-foreground')}
                      >
                        {p}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setAddModalOpen(false)} className="px-4 py-2 text-xs rounded-lg border border-border hover:bg-secondary">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65]">Schedule</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MOM Minutes logger modal */}
      {momModalOpen && selectedMeeting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-border bg-card">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider">Minutes of Meeting (MOM) Logger</h3>
              <button onClick={() => setMomModalOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground"><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={handleMomSave} className="p-5 space-y-4 text-left">
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Recorded Minutes and Action Items</label>
                <textarea 
                  value={momText} 
                  onChange={e => setMomText(e.target.value)} 
                  required 
                  rows={6} 
                  placeholder="Record summary decision markers and action tasks..."
                  className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none focus:ring-1 focus:ring-primary text-foreground" 
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setMomModalOpen(false)} className="px-4 py-2 text-xs rounded-lg border border-border hover:bg-secondary">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65]">Save MOM Minutes</button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
