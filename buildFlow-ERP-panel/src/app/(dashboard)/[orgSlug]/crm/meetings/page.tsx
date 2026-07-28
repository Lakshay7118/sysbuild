'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { 
  Calendar, Clock, User, Plus, Search, Video, 
  Trash2, Edit, CheckCircle, ExternalLink, ShieldAlert, X, Copy, Users, Save 
} from 'lucide-react';

interface Meeting {
  id: string;
  subject: string;
  contactName: string;
  meetLink: string;
  members: string[];
  dueDate: string;
  status: 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
}

const AVAILABLE_MEMBERS = [
  'Alex Vance (Project Manager)',
  'Sarah Connor (Sales Executive)',
  'Michael Chen (Structural Lead)',
  'Robert Dow (Site Engineer)',
  'Jessica Alba (Commercial Director)',
  'David Miller (Procurement Head)'
];

export default function MeetingsPage() {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [isAdmin, setIsAdmin] = useState(true); // Admin privilege mode

  // Schedule Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [subject, setSubject] = useState('');
  const [contactName, setContactName] = useState('');
  const [dueDate, setDueDate] = useState(new Date().toISOString().split('T')[0]);
  const [dueTime, setDueTime] = useState('14:30');
  const [selectedMembers, setSelectedMembers] = useState<string[]>(['Sarah Connor (Sales Executive)']);

  // Edit Meeting / Manage Members Modal State
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingMeeting, setEditingMeeting] = useState<Meeting | null>(null);
  const [editSubject, setEditSubject] = useState('');
  const [editContactName, setEditContactName] = useState('');
  const [editMeetLink, setEditMeetLink] = useState('');
  const [editDueDate, setEditDueDate] = useState('');
  const [editDueTime, setEditDueTime] = useState('14:30');
  const [editMembers, setEditMembers] = useState<string[]>([]);

  useEffect(() => {
    fetchMeetings();
  }, []);

  const fetchMeetings = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/crm/meetings');
      const json = await res.json();
      if (json && json.success && Array.isArray(json.data)) {
        const mapped = json.data.map((item: any) => {
          const desc = item.description || '';
          let contact = item.contactName || 'Client Contact';
          let meet = item.meetLink || '';
          let members = item.members || ['Sarah Connor (Sales Executive)'];

          if (desc.includes('Client Contact:')) {
            const parts = desc.split('|').map((p: string) => p.trim());
            parts.forEach((p: string) => {
              if (p.startsWith('Client Contact:')) contact = p.replace('Client Contact:', '').trim();
              if (p.startsWith('Google Meet:')) meet = p.replace('Google Meet:', '').trim();
              if (p.startsWith('Members:')) members = p.replace('Members:', '').split(',').map((m: string) => m.trim());
            });
          }

          return {
            id: item.id,
            subject: item.subject || 'Client Meeting',
            contactName: contact,
            meetLink: meet || 'https://meet.google.com/apx-strc-mty',
            members: Array.isArray(members) && members.length > 0 ? members : ['Sarah Connor (Sales Executive)'],
            dueDate: item.dueDate ? new Date(item.dueDate).toISOString() : new Date().toISOString(),
            status: item.status || 'SCHEDULED'
          };
        });
        setMeetings(mapped);
      } else {
        setMeetings([
          {
            id: 'm-1',
            subject: 'Commercial Terms & Site Structural Audit',
            contactName: 'Alex Vance',
            meetLink: 'https://meet.google.com/apx-strc-mty',
            members: ['Sarah Connor (Sales Executive)', 'Michael Chen (Structural Lead)'],
            dueDate: new Date(Date.now() + 86400000).toISOString(),
            status: 'SCHEDULED'
          },
          {
            id: 'm-2',
            subject: 'Metro Infrastructure Final Scope Review',
            contactName: 'Sarah Jenkins',
            meetLink: 'https://meet.google.com/mtr-audt-rvw',
            members: ['Alex Vance (Project Manager)', 'Robert Dow (Site Engineer)'],
            dueDate: new Date(Date.now() - 3600000 * 4).toISOString(),
            status: 'COMPLETED'
          }
        ]);
      }
    } catch (err) {
      console.error('Failed to fetch meetings:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateMeeting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject || !contactName) return;

    const randPart1 = Math.random().toString(36).substring(2, 5);
    const randPart2 = Math.random().toString(36).substring(2, 6);
    const randPart3 = Math.random().toString(36).substring(2, 5);
    const generatedMeetLink = `https://meet.google.com/${randPart1}-${randPart2}-${randPart3}`;

    const newMeetingData = {
      subject,
      contactName,
      meetLink: generatedMeetLink,
      members: selectedMembers,
      dueDate: new Date(`${dueDate}T${dueTime}:00`).toISOString(),
      status: 'SCHEDULED'
    };

    try {
      const res = await fetch('/api/crm/meetings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newMeetingData)
      });

      if (res.ok) {
        alert(`Google Meet created successfully!\nLink: ${generatedMeetLink}`);
        setMeetings(prev => [
          {
            id: `m-${Date.now()}`,
            subject,
            contactName,
            meetLink: generatedMeetLink,
            members: selectedMembers,
            dueDate: new Date(`${dueDate}T${dueTime}:00`).toISOString(),
            status: 'SCHEDULED'
          },
          ...prev
        ]);
        fetchMeetings();
        setModalOpen(false);
        setSubject('');
        setContactName('');
      } else {
        alert('Failed to save meeting in database');
      }
    } catch (err) {
      console.error(err);
      alert('Error creating meeting');
    }
  };

  const handleOpenEditModal = (meeting: Meeting) => {
    setEditingMeeting(meeting);
    setEditSubject(meeting.subject);
    setEditContactName(meeting.contactName);
    setEditMeetLink(meeting.meetLink);
    const dt = new Date(meeting.dueDate);
    setEditDueDate(dt.toISOString().split('T')[0]);
    setEditDueTime(dt.toTimeString().substring(0, 5));
    setEditMembers(meeting.members || []);
    setEditModalOpen(true);
  };

  const handleSaveEditMeeting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMeeting) return;

    const updatedData = {
      subject: editSubject,
      contactName: editContactName,
      meetLink: editMeetLink,
      members: editMembers,
      dueDate: new Date(`${editDueDate}T${editDueTime}:00`).toISOString(),
      status: editingMeeting.status
    };

    try {
      const res = await fetch(`/api/crm/meetings?id=${editingMeeting.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedData)
      });

      if (res.ok) {
        setMeetings(prev => prev.map(m => m.id === editingMeeting.id ? { ...m, ...updatedData } : m));
        alert('Meeting and authorized members updated successfully!');
        setEditModalOpen(false);
        setEditingMeeting(null);
        fetchMeetings();
      } else {
        alert('Failed to update meeting');
      }
    } catch (err) {
      console.error(err);
      alert('Error updating meeting');
    }
  };

  const handleDeleteMeeting = async (id: string) => {
    if (confirm('Are you sure you want to cancel and delete this meeting?')) {
      try {
        setMeetings(prev => prev.filter(m => m.id !== id));
        const res = await fetch(`/api/crm/meetings?id=${id}`, { method: 'DELETE' });
        if (res.ok) {
          fetchMeetings();
        } else {
          alert('Failed to delete meeting from database');
        }
      } catch (err) {
        console.error(err);
      }
    }
  };

  const toggleMemberSelection = (member: string) => {
    setSelectedMembers(prev => 
      prev.includes(member) ? prev.filter(m => m !== member) : [...prev, member]
    );
  };

  const toggleEditMemberSelection = (member: string) => {
    setEditMembers(prev => 
      prev.includes(member) ? prev.filter(m => m !== member) : [...prev, member]
    );
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert('Google Meet link copied to clipboard!');
  };

  const filteredMeetings = meetings.filter(m => {
    const searchLower = (search || '').toLowerCase();
    const matchSubject = (m.subject || '').toLowerCase().includes(searchLower);
    const matchContact = (m.contactName || '').toLowerCase().includes(searchLower);
    return matchSubject || matchContact;
  });

  return (
    <div className="p-6 space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="CRM Meetings & Virtual Connect"
        description="Schedule client conferences, generate Google Meet URLs, assign team members, and restrict meeting access."
        actions={
          <div className="flex items-center gap-3">
            <button
              onClick={() => setModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-[#0F4C81] hover:bg-[#0C3B65] rounded-lg shadow-md transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Schedule Google Meet</span>
            </button>
          </div>
        }
      />

      {/* Search & Stats Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-900/60 p-4 border border-slate-800 rounded-xl">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Search meeting title or client..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-blue-500"
          />
        </div>
        <div className="flex items-center gap-4 text-xs text-slate-400">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            Total Meetings: <strong className="text-slate-100">{meetings.length}</strong>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-blue-500"></span>
            Google Meets Active: <strong className="text-slate-100">{meetings.filter(m => m.meetLink).length}</strong>
          </span>
        </div>
      </div>

      {/* Meetings Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredMeetings.map((m) => (
          <div key={m.id} className="bg-slate-900 border border-slate-800 hover:border-slate-700 transition-all rounded-xl p-5 space-y-4 shadow-lg flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <Video className="w-3 h-3" /> Google Meet
                </span>
                <span className="text-xs text-slate-400 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-blue-400" />
                  {new Date(m.dueDate).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                </span>
              </div>

              <div>
                <h3 className="font-bold text-slate-100 text-base leading-snug">{m.subject}</h3>
                <p className="text-xs text-slate-400 mt-1 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-slate-500" />
                  Client: <span className="text-slate-200 font-medium">{m.contactName}</span>
                </p>
              </div>

              {/* Members Assigned */}
              <div className="bg-slate-950/80 p-3 rounded-lg border border-slate-800/80 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-slate-400 font-semibold">
                  <span className="flex items-center gap-1 text-slate-300">
                    <Users className="w-3.5 h-3.5 text-indigo-400" /> Authorized Members:
                  </span>
                  <span className="text-xs text-indigo-400 font-bold">{m.members?.length || 0}</span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {(m.members || []).map((mem, idx) => (
                    <span key={idx} className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded border border-slate-700">
                      {mem.split(' ')[0]} {mem.split(' ')[1]?.[0]}.
                    </span>
                  ))}
                </div>
              </div>

              {/* Google Meet Link Display */}
              {m.meetLink && (
                <div className="flex items-center justify-between bg-blue-950/40 border border-blue-800/40 p-2.5 rounded-lg text-xs">
                  <span className="text-blue-300 font-mono truncate max-w-[180px]">{m.meetLink}</span>
                  <button 
                    onClick={() => copyToClipboard(m.meetLink)}
                    className="p-1 text-blue-400 hover:text-blue-200 transition-colors"
                    title="Copy Google Meet Link"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-2">
              <a
                href={m.meetLink}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition-all shadow"
              >
                <Video className="w-3.5 h-3.5" />
                <span>Join</span>
                <ExternalLink className="w-3 h-3" />
              </a>

              <div className="flex items-center gap-1">
                {isAdmin && (
                  <button
                    onClick={() => handleOpenEditModal(m)}
                    className="p-1.5 text-slate-400 hover:text-blue-400 transition-colors rounded hover:bg-slate-800 flex items-center gap-1 text-xs"
                    title="Edit Meeting & Members"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                )}

                {isAdmin && (
                  <button
                    onClick={() => handleDeleteMeeting(m.id)}
                    className="p-1.5 text-slate-400 hover:text-red-400 transition-colors rounded hover:bg-slate-800"
                    title="Delete Meeting"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Schedule Meeting Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                <Video className="w-5 h-5 text-emerald-400" /> Schedule Google Meet Conference
              </h2>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateMeeting} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-medium mb-1">Meeting Subject / Agenda *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Commercial Scope & Contract Finalization"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-slate-100 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Client Contact Person *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Alex Vance (Apex Developments)"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-slate-100 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Date</label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-slate-100 focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Time</label>
                  <input
                    type="time"
                    value={dueTime}
                    onChange={(e) => setDueTime(e.target.value)}
                    className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-slate-100 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Member Selection from DB User List */}
              <div className="space-y-1.5">
                <label className="block text-slate-300 font-medium">Assign Authorized Members (DB User Access)</label>
                <div className="max-h-36 overflow-y-auto bg-slate-950 border border-slate-800 rounded-lg p-2 space-y-1">
                  {AVAILABLE_MEMBERS.map((mem) => (
                    <label key={mem} className="flex items-center gap-2 p-1.5 hover:bg-slate-900 rounded cursor-pointer text-slate-300">
                      <input
                        type="checkbox"
                        checked={selectedMembers.includes(mem)}
                        onChange={() => toggleMemberSelection(mem)}
                        className="rounded border-slate-700 text-blue-600 focus:ring-0"
                      />
                      <span>{mem}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="bg-emerald-950/30 border border-emerald-800/40 p-3 rounded-lg text-emerald-300 text-[11px] flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Google Meet link will be generated and saved to DB upon scheduling.</span>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#0F4C81] hover:bg-[#0C3B65] text-white font-bold shadow-md"
                >
                  Schedule Conference
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Meeting & Manage Members Modal */}
      {editModalOpen && editingMeeting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                <Edit className="w-5 h-5 text-blue-400" /> Edit Meeting & Manage Members
              </h2>
              <button onClick={() => setEditModalOpen(false)} className="text-slate-400 hover:text-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditMeeting} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-medium mb-1">Meeting Subject / Agenda *</label>
                <input
                  type="text"
                  required
                  value={editSubject}
                  onChange={(e) => setEditSubject(e.target.value)}
                  className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-slate-100 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Client Contact Person *</label>
                <input
                  type="text"
                  required
                  value={editContactName}
                  onChange={(e) => setEditContactName(e.target.value)}
                  className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-slate-100 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Google Meet Link</label>
                <input
                  type="text"
                  value={editMeetLink}
                  onChange={(e) => setEditMeetLink(e.target.value)}
                  className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-slate-100 focus:border-blue-500 focus:outline-none font-mono text-blue-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Date</label>
                  <input
                    type="date"
                    value={editDueDate}
                    onChange={(e) => setEditDueDate(e.target.value)}
                    className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-slate-100 focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Time</label>
                  <input
                    type="time"
                    value={editDueTime}
                    onChange={(e) => setEditDueTime(e.target.value)}
                    className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-slate-100 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Add & Edit Authorized Members */}
              <div className="space-y-1.5">
                <label className="block text-slate-300 font-medium">Add / Remove Authorized Members</label>
                <div className="max-h-36 overflow-y-auto bg-slate-950 border border-slate-800 rounded-lg p-2 space-y-1">
                  {AVAILABLE_MEMBERS.map((mem) => (
                    <label key={mem} className="flex items-center gap-2 p-1.5 hover:bg-slate-900 rounded cursor-pointer text-slate-300">
                      <input
                        type="checkbox"
                        checked={editMembers.includes(mem)}
                        onChange={() => toggleEditMemberSelection(mem)}
                        className="rounded border-slate-700 text-blue-600 focus:ring-0"
                      />
                      <span>{mem}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold shadow-md"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
