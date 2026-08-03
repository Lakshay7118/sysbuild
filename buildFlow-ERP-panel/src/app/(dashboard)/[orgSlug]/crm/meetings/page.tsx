'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { PageHeader } from '@/components/layout/page-header';
import { authFetch } from '@/lib/auth-fetch';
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

interface MeetingParticipant {
  id: string;
  name: string;
  category: 'Client' | 'Client Contact' | 'Vendor' | 'Staff / Employee';
  email?: string;
  role?: string;
}

export default function MeetingsPage() {
  const params = useParams<{ orgSlug: string }>();
  const organizationSlug = String(params?.orgSlug || 'organization').replace(/[^a-zA-Z0-9-]/g, '-');
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const isAdmin = true;
  const [participants, setParticipants] = useState<MeetingParticipant[]>([]);
  const [participantsLoading, setParticipantsLoading] = useState(true);

  // Schedule Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [subject, setSubject] = useState('');
  const [contactName, setContactName] = useState('');
  const [dueDate, setDueDate] = useState(new Date().toISOString().split('T')[0]);
  const [dueTime, setDueTime] = useState('14:30');
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);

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
    fetchMeetingParticipants();
  }, []);

  const fetchMeetingParticipants = async () => {
    try {
      setParticipantsLoading(true);
      const [membersRes, clientsRes, vendorsRes] = await Promise.all([
        authFetch('/api/members'),
        authFetch('/api/crm/customers'),
        authFetch('/api/procurement/vendors'),
      ]);

      const [membersJson, clientsJson, vendorsJson] = await Promise.all([
        membersRes.json().catch(() => null),
        clientsRes.json().catch(() => null),
        vendorsRes.json().catch(() => null),
      ]);

      const nextParticipants: MeetingParticipant[] = [];
      const addParticipant = (participant: MeetingParticipant) => {
        if (participant.name.trim() && !nextParticipants.some((item) => item.id === participant.id)) {
          nextParticipants.push({ ...participant, name: participant.name.trim() });
        }
      };

      const members = Array.isArray(membersJson?.data) ? membersJson.data : [];
      members.forEach((member: any) => {
        const user = member.user || member;
        const name = [user.firstName, user.lastName].filter(Boolean).join(' ') || user.email || 'Organization Member';
        addParticipant({
          id: `staff:${user.id || user.email || name}`,
          name,
          category: 'Staff / Employee',
          email: user.email,
          role: member.role?.name || member.role?.slug,
        });
      });

      const clients = Array.isArray(clientsJson?.data) ? clientsJson.data : [];
      clients.forEach((client: any) => {
        addParticipant({
          id: `client:${client.id}`,
          name: client.name,
          category: 'Client',
          email: client.email,
        });

        (Array.isArray(client.contacts) ? client.contacts : []).forEach((contact: any) => {
          addParticipant({
            id: `client-contact:${contact.id}`,
            name: contact.name,
            category: 'Client Contact',
            email: contact.email,
            role: contact.title,
          });
        });
      });

      const vendors = Array.isArray(vendorsJson?.data)
        ? vendorsJson.data
        : Array.isArray(vendorsJson)
          ? vendorsJson
          : [];
      vendors.forEach((vendor: any) => {
        addParticipant({
          id: `vendor:${vendor.id}`,
          name: vendor.name,
          category: 'Vendor',
          email: vendor.email,
          role: vendor.contactPerson,
        });
      });

      setParticipants(nextParticipants.sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name)));
    } catch (err) {
      console.error('Failed to fetch organization meeting participants:', err);
      setParticipants([]);
    } finally {
      setParticipantsLoading(false);
    }
  };

  const fetchMeetings = async () => {
    try {
      setLoading(true);
      const res = await authFetch('/api/crm/meetings');
      const json = await res.json();
      if (json && json.success && Array.isArray(json.data)) {
        const mapped = json.data
          .filter((item: any) => item.type === 'MEETING')
          .map((item: any) => {
          const desc = item.description || '';
          let contact = item.contactName || '';
          let meet = item.meetLink || '';
          let members = item.members || [];

          if (desc.includes('Client Contact:')) {
            const parts = desc.split('|').map((p: string) => p.trim());
            parts.forEach((p: string) => {
              if (p.startsWith('Client Contact:')) contact = p.replace('Client Contact:', '').trim();
              if (p.startsWith('Meeting Link:')) meet = p.replace('Meeting Link:', '').trim();
              if (p.startsWith('Google Meet:')) meet = p.replace('Google Meet:', '').trim();
              if (p.startsWith('Members:')) members = p.replace('Members:', '').split(',').map((m: string) => m.trim());
            });
          }

          return {
            id: item.id,
            subject: item.subject || 'Client Meeting',
            contactName: contact,
            meetLink: meet,
            members: Array.isArray(members) ? members.filter(Boolean) : [],
            dueDate: item.dueDate ? new Date(item.dueDate).toISOString() : new Date().toISOString(),
            status: item.status || 'SCHEDULED'
          };
          });
        setMeetings(mapped);
      } else {
        setMeetings([]);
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

    const roomToken = Math.random().toString(36).slice(2, 10);
    const generatedMeetLink = `https://meet.jit.si/BuildFlow-${organizationSlug}-${Date.now()}-${roomToken}`;

    const newMeetingData = {
      subject,
      type: 'MEETING',
      contactName,
      meetLink: generatedMeetLink,
      members: selectedMembers,
      dueDate: new Date(`${dueDate}T${dueTime}:00`).toISOString(),
      status: 'SCHEDULED'
    };

    try {
      const res = await authFetch('/api/crm/meetings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newMeetingData)
      });

      const result = await res.json().catch(() => null);
      if (res.ok && result?.success !== false) {
        alert(`Video meeting created successfully!\nLink: ${generatedMeetLink}`);
        await fetchMeetings();
        setModalOpen(false);
        setSubject('');
        setContactName('');
        setSelectedMembers([]);
      } else {
        alert(result?.error?.message || 'Failed to save meeting in database');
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
      const res = await authFetch(`/api/crm/meetings?id=${editingMeeting.id}`, {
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
        const res = await authFetch(`/api/crm/meetings?id=${id}`, { method: 'DELETE' });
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

  const formatParticipant = (participant: MeetingParticipant) => (
    `${participant.category}: ${participant.name}${participant.role ? ` (${participant.role})` : ''}${participant.email ? ` - ${participant.email}` : ''}`
  );

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert('Video meeting link copied to clipboard!');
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
        description="Schedule client conferences, generate secure video meeting rooms, assign team members, and restrict meeting access."
        actions={
          <div className="flex items-center gap-3">
            <button
              onClick={() => setModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-[#0F4C81] hover:bg-[#0C3B65] rounded-lg shadow-md transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Schedule Video Meeting</span>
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
            Video Meetings Active: <strong className="text-slate-100">{meetings.filter(m => m.meetLink).length}</strong>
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
                  <Video className="w-3 h-3" /> Video Meeting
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

              {/* Video Meeting Link Display */}
              {m.meetLink && (
                <div className="flex items-center justify-between bg-blue-950/40 border border-blue-800/40 p-2.5 rounded-lg text-xs">
                  <span className="text-blue-300 font-mono truncate max-w-[180px]">{m.meetLink}</span>
                  <button 
                    onClick={() => copyToClipboard(m.meetLink)}
                    className="p-1 text-blue-400 hover:text-blue-200 transition-colors"
                    title="Copy video meeting link"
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
                <Video className="w-5 h-5 text-emerald-400" /> Schedule Video Meeting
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
                <select
                  required
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  disabled={participantsLoading}
                  className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-slate-100 focus:border-blue-500 focus:outline-none"
                >
                  <option value="">
                    {participantsLoading ? 'Loading organization contacts...' : 'Select a client, vendor, or employee'}
                  </option>
                  {participants.map((participant) => {
                    const label = formatParticipant(participant);
                    return <option key={`contact-${participant.id}`} value={label}>{label}</option>;
                  })}
                </select>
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
                  {participantsLoading ? (
                    <p className="p-1.5 text-slate-500">Loading organization users...</p>
                  ) : participants.length === 0 ? (
                    <p className="p-1.5 text-slate-500">No organization users found.</p>
                  ) : participants.map((participant) => {
                    const label = formatParticipant(participant);
                    return <label key={`member-${participant.id}`} className="flex items-center gap-2 p-1.5 hover:bg-slate-900 rounded cursor-pointer text-slate-300">
                      <input
                        type="checkbox"
                        checked={selectedMembers.includes(label)}
                        onChange={() => toggleMemberSelection(label)}
                        className="rounded border-slate-700 text-blue-600 focus:ring-0"
                      />
                      <span>{label}</span>
                    </label>;
                  })}
                </div>
              </div>

              <div className="bg-emerald-950/30 border border-emerald-800/40 p-3 rounded-lg text-emerald-300 text-[11px] flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>A real Jitsi video room will be generated and saved to the database upon scheduling.</span>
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
                <select
                  required
                  value={editContactName}
                  onChange={(e) => setEditContactName(e.target.value)}
                  disabled={participantsLoading}
                  className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-lg text-slate-100 focus:border-blue-500 focus:outline-none"
                >
                  {editContactName && !participants.some((participant) => formatParticipant(participant) === editContactName) && (
                    <option value={editContactName}>{editContactName}</option>
                  )}
                  <option value="">
                    {participantsLoading ? 'Loading organization contacts...' : 'Select a client, vendor, or employee'}
                  </option>
                  {participants.map((participant) => {
                    const label = formatParticipant(participant);
                    return <option key={`edit-contact-${participant.id}`} value={label}>{label}</option>;
                  })}
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Video Meeting Link</label>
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
                  {participantsLoading ? (
                    <p className="p-1.5 text-slate-500">Loading organization users...</p>
                  ) : participants.length === 0 ? (
                    <p className="p-1.5 text-slate-500">No organization users found.</p>
                  ) : participants.map((participant) => {
                    const label = formatParticipant(participant);
                    return <label key={`edit-member-${participant.id}`} className="flex items-center gap-2 p-1.5 hover:bg-slate-900 rounded cursor-pointer text-slate-300">
                      <input
                        type="checkbox"
                        checked={editMembers.includes(label)}
                        onChange={() => toggleEditMemberSelection(label)}
                        className="rounded border-slate-700 text-blue-600 focus:ring-0"
                      />
                      <span>{label}</span>
                    </label>;
                  })}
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
