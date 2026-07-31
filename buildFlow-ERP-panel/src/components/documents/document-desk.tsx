'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { cn, formatDate } from '@/lib/utils';
import {
  Check,
  Download,
  Eye,
  FileImage,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  History,
  Link2,
  Loader2,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';

type DocumentStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | string;

interface DocumentRecord {
  id: string;
  name: string;
  type: string;
  version?: string;
  category?: string;
  fileUrl?: string;
  fileSize?: number;
  mimeType?: string;
  status: DocumentStatus;
  tags?: string[] | string;
  createdAt?: string;
  updatedAt?: string;
  project?: { id: string; name: string };
  uploadedBy?: { id: string; name?: string; email?: string };
}

interface ProjectOption {
  id: string;
  name: string;
}

interface DocumentDeskProps {
  title: string;
  description: string;
  documentType: string;
  defaultCategory: string;
  uploadLabel?: string;
}

const unwrapList = (json: any) => (Array.isArray(json) ? json : json?.data || []);

function bytesToSize(bytes?: number) {
  if (!bytes) return 'Not set';
  const units = ['B', 'KB', 'MB', 'GB'];
  let value = bytes;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }
  return `${value.toFixed(value >= 10 || unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`;
}

function normalizeTags(tags?: string[] | string) {
  if (Array.isArray(tags)) return tags;
  if (typeof tags === 'string') {
    try {
      const parsed = JSON.parse(tags);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return tags.split(',').map((tag) => tag.trim()).filter(Boolean);
    }
  }
  return [];
}

function getFileKind(doc: Pick<DocumentRecord, 'mimeType' | 'fileUrl' | 'name'>) {
  const mime = (doc.mimeType || '').toLowerCase();
  const fileName = `${doc.name || ''} ${doc.fileUrl || ''}`.toLowerCase();

  if (mime.startsWith('image/') || /\.(png|jpe?g|gif|webp|bmp|svg)(\?|$)/.test(fileName)) return 'image';
  if (mime === 'application/pdf' || /\.pdf(\?|$)/.test(fileName)) return 'pdf';
  if (
    /\.(docx?|xlsx?|pptx?)(\?|$)/.test(fileName) ||
    [
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    ].includes(mime)
  ) {
    return 'office';
  }
  if (mime.startsWith('text/') || /\.(txt|csv|json|xml)(\?|$)/.test(fileName)) return 'embed';
  return 'generic';
}

function DocumentTypeIcon({ doc }: { doc: DocumentRecord }) {
  const kind = getFileKind(doc);
  if (kind === 'image') return <FileImage className="h-4 w-4 text-emerald-600 shrink-0" />;
  if (kind === 'office') return <FileSpreadsheet className="h-4 w-4 text-primary shrink-0" />;
  return <FileText className="h-4 w-4 text-primary shrink-0" />;
}

export function DocumentDesk({
  title,
  description,
  documentType,
  defaultCategory,
  uploadLabel = 'Upload Document',
}: DocumentDeskProps) {
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const [name, setName] = useState('');
  const [projectId, setProjectId] = useState('');
  const [version, setVersion] = useState('1.0');
  const [category, setCategory] = useState(defaultCategory);
  const [tags, setTags] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileUrl, setFileUrl] = useState('');

  const selectedDocument = documents.find((doc) => doc.id === selectedId) || null;

  const loadData = async () => {
    try {
      setIsLoading(true);
      setError('');
      const [docsRes, projectsRes] = await Promise.all([
        fetch(`/api/documents?type=${encodeURIComponent(documentType)}`, { cache: 'no-store' }),
        fetch('/api/projects', { cache: 'no-store' }),
      ]);

      const docsJson = docsRes.ok ? await docsRes.json() : { data: [] };
      const projectsJson = projectsRes.ok ? await projectsRes.json() : { data: [] };
      const nextDocs = unwrapList(docsJson);

      setDocuments(nextDocs);
      setProjects(
        unwrapList(projectsJson)
          .map((project: any) => ({ id: project.id, name: project.name }))
          .filter((project: ProjectOption) => project.id && project.name)
      );
      setSelectedId((current) => (current && nextDocs.some((doc: DocumentRecord) => doc.id === current) ? current : nextDocs[0]?.id || ''));
    } catch (err: any) {
      setError(err.message || 'Failed to load documents');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [documentType]);

  useEffect(() => {
    setCategory(defaultCategory);
  }, [defaultCategory]);

  const filteredDocuments = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return documents;
    return documents.filter((doc) => {
      const haystack = [
        doc.name,
        doc.version,
        doc.category,
        doc.status,
        doc.project?.name,
        ...normalizeTags(doc.tags),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [documents, search]);

  const approvedCount = documents.filter((doc) => doc.status === 'APPROVED').length;
  const pendingCount = documents.filter((doc) => doc.status === 'PENDING').length;

  const openUploadModal = () => {
    setName('');
    setProjectId('');
    setVersion('1.0');
    setCategory(defaultCategory);
    setTags('');
    setSelectedFile(null);
    setFileUrl('');
    setError('');
    setModalOpen(true);
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] || null;
    setSelectedFile(file);
    if (file && !name.trim()) {
      setName(file.name);
    }
  };

  const createDocument = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      setError('');
      setIsSaving(true);

      if (!selectedFile && !fileUrl.trim()) {
        throw new Error('Choose a file to upload or paste an existing file URL.');
      }

      let res: Response;

      if (selectedFile) {
        const formData = new FormData();
        formData.append('file', selectedFile);
        formData.append('name', name || selectedFile.name);
        formData.append('type', documentType);
        formData.append('version', version);
        formData.append('category', category);
        if (projectId) formData.append('projectId', projectId);
        if (tags) formData.append('tags', tags);

        res = await fetch('/api/documents', {
          method: 'POST',
          body: formData,
        });
      } else {
        const payload: Record<string, any> = {
          name,
          type: documentType,
          version,
          category,
          tags: tags.split(',').map((tag) => tag.trim()).filter(Boolean),
          fileUrl,
        };

        if (projectId) payload.projectId = projectId;

        res = await fetch('/api/documents', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      }

      const json = await res.json();
      if (!res.ok || json?.success === false) {
        throw new Error(json?.error?.message || 'Failed to create document');
      }

      setModalOpen(false);
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to create document');
    } finally {
      setIsSaving(false);
    }
  };

  const updateStatus = async (doc: DocumentRecord, action: 'approve' | 'reject') => {
    try {
      setError('');
      const res = await fetch(`/api/documents/${doc.id}/${action}`, { method: 'POST' });
      const json = await res.json();
      if (!res.ok || json?.success === false) {
        throw new Error(json?.error?.message || `Failed to ${action} document`);
      }
      await loadData();
    } catch (err: any) {
      setError(err.message || `Failed to ${action} document`);
    }
  };

  const deleteDocument = async (doc: DocumentRecord) => {
    try {
      setError('');
      const res = await fetch(`/api/documents/${doc.id}`, { method: 'DELETE' });
      const json = await res.json();
      if (!res.ok || json?.success === false) {
        throw new Error(json?.error?.message || 'Failed to delete document');
      }
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Failed to delete document');
    }
  };

  const shareDocument = async (doc: DocumentRecord) => {
    const link = doc.fileUrl || `${window.location.origin}${window.location.pathname}?document=${doc.id}`;
    await navigator.clipboard?.writeText(link);
  };

  const statusClass = (status: DocumentStatus) =>
    status === 'APPROVED'
      ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
      : status === 'REJECTED'
        ? 'bg-red-500/10 text-red-600 border-red-500/20'
        : 'bg-amber-500/10 text-amber-600 border-amber-500/20';

  const renderPreview = () => {
    if (!selectedDocument?.fileUrl) {
      return (
        <div className="h-full min-h-[420px] flex flex-col items-center justify-center text-center space-y-3">
          <FileText className="h-14 w-14 text-primary" />
          <p className="text-xs text-muted-foreground">No hosted file URL is attached to this document record yet.</p>
        </div>
      );
    }

    const kind = getFileKind(selectedDocument);
    const titleText = `${selectedDocument.name} preview`;

    if (kind === 'image') {
      return (
        <img
          src={selectedDocument.fileUrl}
          alt={selectedDocument.name}
          className="max-h-[72vh] w-full object-contain bg-black/5"
        />
      );
    }

    if (kind === 'pdf' || kind === 'embed') {
      return (
        <iframe
          src={selectedDocument.fileUrl}
          title={titleText}
          className="h-[72vh] w-full border-0 bg-white"
        />
      );
    }

    if (kind === 'office') {
      return (
        <iframe
          src={`https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(selectedDocument.fileUrl)}`}
          title={titleText}
          className="h-[72vh] w-full border-0 bg-white"
        />
      );
    }

    return (
      <div className="space-y-4">
        <iframe
          src={selectedDocument.fileUrl}
          title={titleText}
          className="h-[58vh] w-full border-0 bg-white"
        />
        <div className="flex items-center justify-center gap-2 text-xs font-bold">
          <a
            href={selectedDocument.fileUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded border border-border bg-background px-3 py-2 text-primary hover:bg-secondary"
          >
            <Eye className="h-3.5 w-3.5" /> Open File
          </a>
          <a
            href={selectedDocument.fileUrl}
            download
            className="inline-flex items-center gap-1 rounded border border-border bg-background px-3 py-2 text-primary hover:bg-secondary"
          >
            <Download className="h-3.5 w-3.5" /> Download
          </a>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title={title}
        description={description}
        actions={
          <div className="flex items-center gap-2">
            <button
              onClick={loadData}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg border border-border bg-card hover:bg-secondary text-muted-foreground hover:text-foreground transition-all shadow-xs"
            >
              <RefreshCw className={cn('h-3.5 w-3.5', isLoading && 'animate-spin')} />
              <span>Sync</span>
            </button>
            <button
              onClick={openUploadModal}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] transition-all shadow-md"
            >
              <Upload className="h-4 w-4" />
              <span>{uploadLabel}</span>
            </button>
          </div>
        }
      />

      {error && (
        <div className="rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-xs font-semibold text-red-600">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="p-4 rounded-lg border border-border bg-card shadow-sm">
          <span className="text-[9px] font-black text-muted-foreground uppercase tracking-wider block">Total Files</span>
          <span className="text-lg font-black text-foreground block mt-1">{documents.length}</span>
        </div>
        <div className="p-4 rounded-lg border border-border bg-card shadow-sm">
          <span className="text-[9px] font-black text-muted-foreground uppercase tracking-wider block">Approved</span>
          <span className="text-lg font-black text-emerald-600 block mt-1">{approvedCount}</span>
        </div>
        <div className="p-4 rounded-lg border border-border bg-card shadow-sm">
          <span className="text-[9px] font-black text-muted-foreground uppercase tracking-wider block">Pending Review</span>
          <span className="text-lg font-black text-amber-600 block mt-1">{pendingCount}</span>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <section className="rounded-lg border border-border bg-card shadow-sm overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
            <h4 className="text-xs font-black text-foreground uppercase tracking-wider flex items-center gap-1.5">
              <FolderOpen className="h-4 w-4 text-primary" />
              {defaultCategory}
            </h4>
            <div className="relative w-full sm:max-w-xs text-xs">
              <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search documents"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="w-full pl-8 pr-3 py-1.5 border border-border rounded-lg bg-background focus:outline-none"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="bg-secondary/40 border-b border-border font-semibold uppercase tracking-wider text-muted-foreground">
                  <th className="p-4">Document</th>
                  <th className="p-4">Project</th>
                  <th className="p-4">Version</th>
                  <th className="p-4">Uploaded</th>
                  <th className="p-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredDocuments.map((doc) => (
                  <tr
                    key={doc.id}
                    onClick={() => setSelectedId(doc.id)}
                    className={cn('cursor-pointer hover:bg-secondary/15 transition-all', selectedId === doc.id && 'bg-primary/5')}
                  >
                    <td className="p-4">
                      <div className="flex items-center gap-2 min-w-[220px]">
                        <DocumentTypeIcon doc={doc} />
                        <div className="min-w-0">
                          <span className="font-bold text-foreground block truncate">{doc.name}</span>
                          <span className="text-[10px] text-muted-foreground">{doc.category || defaultCategory} · {bytesToSize(doc.fileSize)}</span>
                        </div>
                      </div>
                    </td>
                    <td className="p-4 text-muted-foreground font-semibold">{doc.project?.name || 'General'}</td>
                    <td className="p-4 font-bold text-foreground">v{doc.version || '1.0'}</td>
                    <td className="p-4 text-muted-foreground">{doc.createdAt ? formatDate(doc.createdAt) : 'N/A'}</td>
                    <td className="p-4">
                      <span className={cn('text-[9px] font-black px-2 py-0.5 rounded border uppercase', statusClass(doc.status))}>
                        {doc.status.replace(/_/g, ' ')}
                      </span>
                    </td>
                  </tr>
                ))}
                {filteredDocuments.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-10 text-center text-xs text-muted-foreground font-semibold">
                      No backend documents found for this section.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <aside className="rounded-lg border border-border bg-card shadow-sm p-4 min-h-[420px]">
          {selectedDocument ? (
            <div className="h-full flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div className="border-b border-border pb-3">
                  <h4 className="font-extrabold text-xs text-foreground uppercase tracking-wide break-words">{selectedDocument.name}</h4>
                  <span className="text-[10px] text-muted-foreground block font-bold mt-1">Document ID: {selectedDocument.id}</span>
                </div>

                <div className="space-y-3 text-xs text-muted-foreground">
                  <div className="flex justify-between gap-3">
                    <span>Version</span>
                    <span className="font-semibold text-foreground">v{selectedDocument.version || '1.0'}</span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span>Category</span>
                    <span className="font-semibold text-foreground">{selectedDocument.category || defaultCategory}</span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span>Uploaded By</span>
                    <span className="font-semibold text-foreground text-right">{selectedDocument.uploadedBy?.name || selectedDocument.uploadedBy?.email || 'System User'}</span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span>Review Status</span>
                    <span className="font-bold text-foreground">{selectedDocument.status}</span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span>File Type</span>
                    <span className="font-semibold text-foreground text-right">{selectedDocument.mimeType || 'Detected from URL'}</span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span>File Size</span>
                    <span className="font-semibold text-foreground">{bytesToSize(selectedDocument.fileSize)}</span>
                  </div>
                </div>

                <div className="border-t border-border/80 pt-3 space-y-2">
                  <span className="text-[9px] font-bold text-muted-foreground uppercase flex items-center gap-1">
                    <History className="h-3.5 w-3.5" />
                    Revision Log
                  </span>
                  <div className="p-2 border border-border rounded-lg bg-secondary/15 space-y-1 text-[10px]">
                    <div className="flex justify-between font-bold text-foreground">
                      <span>v{selectedDocument.version || '1.0'}</span>
                      <span>Current</span>
                    </div>
                    <span className="text-muted-foreground block">
                      Created {selectedDocument.createdAt ? formatDate(selectedDocument.createdAt) : 'N/A'}
                    </span>
                    <span className="text-muted-foreground block">
                      Updated {selectedDocument.updatedAt ? formatDate(selectedDocument.updatedAt) : 'N/A'}
                    </span>
                  </div>
                </div>

                {normalizeTags(selectedDocument.tags).length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {normalizeTags(selectedDocument.tags).map((tag) => (
                      <span key={tag} className="px-2 py-1 rounded border border-border bg-secondary/30 text-[10px] font-bold text-muted-foreground">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="border-t border-border/80 pt-3 space-y-2 text-[10px] font-bold">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setPreviewOpen(true)}
                    disabled={!selectedDocument.fileUrl}
                    className="flex items-center justify-center gap-1 py-1.5 rounded border border-border bg-background hover:bg-secondary text-primary transition-all shadow-sm disabled:pointer-events-none disabled:opacity-45"
                  >
                    <Eye className="h-3.5 w-3.5" /> Preview
                  </button>
                  <a
                    href={selectedDocument.fileUrl || undefined}
                    target="_blank"
                    rel="noreferrer"
                    aria-disabled={!selectedDocument.fileUrl}
                    className={cn(
                      'flex items-center justify-center gap-1 py-1.5 rounded border border-border bg-background hover:bg-secondary text-primary transition-all shadow-sm',
                      !selectedDocument.fileUrl && 'pointer-events-none opacity-45'
                    )}
                  >
                    <Download className="h-3.5 w-3.5" /> Download
                  </a>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => shareDocument(selectedDocument)}
                    className="flex items-center justify-center gap-1 py-1.5 rounded border border-border bg-background hover:bg-secondary text-primary transition-all shadow-sm"
                  >
                    <Link2 className="h-3.5 w-3.5" /> Share
                  </button>
                  {selectedDocument.status === 'APPROVED' ? (
                    <button
                      onClick={() => updateStatus(selectedDocument, 'reject')}
                      className="flex items-center justify-center gap-1 py-1.5 rounded border border-amber-500 bg-amber-600 hover:bg-amber-700 text-white transition-all shadow-sm"
                    >
                      <X className="h-3.5 w-3.5" /> Revoke
                    </button>
                  ) : (
                    <button
                      onClick={() => updateStatus(selectedDocument, 'approve')}
                      className="flex items-center justify-center gap-1 py-1.5 rounded border border-emerald-500 bg-emerald-600 hover:bg-emerald-700 text-white transition-all shadow-sm"
                    >
                      <Check className="h-3.5 w-3.5" /> Approve
                    </button>
                  )}
                </div>
                <button
                  onClick={() => deleteDocument(selectedDocument)}
                  className="w-full py-1.5 rounded border border-red-500/20 bg-red-500/10 hover:bg-red-500/15 text-red-600 transition-all flex items-center justify-center gap-1 shadow-sm"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete Document
                </button>
              </div>
            </div>
          ) : (
            <div className="h-full min-h-[360px] flex flex-col items-center justify-center text-center text-muted-foreground text-xs space-y-1.5">
              <FileText className="h-7 w-7 text-muted-foreground/60" />
              <span>Select a backend document to review details and actions.</span>
            </div>
          )}
        </aside>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-card border border-border rounded-lg shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-border bg-card">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider">{uploadLabel}</h3>
              <button onClick={() => setModalOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={createDocument} className="p-5 space-y-4 text-left">
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Document Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  required
                  placeholder="Document title with extension"
                  className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Project</label>
                  <select
                    value={projectId}
                    onChange={(event) => setProjectId(event.target.value)}
                    className="w-full px-2 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none"
                  >
                    <option value="">General document</option>
                    {projects.map((project) => (
                      <option key={project.id} value={project.id}>
                        {project.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Version</label>
                  <input
                    type="text"
                    value={version}
                    onChange={(event) => setVersion(event.target.value)}
                    required
                    className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Category</label>
                <input
                  type="text"
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  required
                  className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Upload File</label>
                <input
                  type="file"
                  accept={documentType === 'PHOTO' ? 'image/*' : 'image/*,application/pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.dwg,.dxf'}
                  onChange={handleFileChange}
                  className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none file:mr-3 file:rounded file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-white"
                />
                {selectedFile && (
                  <span className="mt-1.5 block text-[10px] font-semibold text-muted-foreground">
                    {selectedFile.name} - {bytesToSize(selectedFile.size)}
                  </span>
                )}
              </div>

              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Existing File URL</label>
                <input
                  type="url"
                  value={fileUrl}
                  onChange={(event) => setFileUrl(event.target.value)}
                  placeholder="https://..."
                  disabled={!!selectedFile}
                  className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none disabled:opacity-50"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Tags</label>
                <input
                  type="text"
                  value={tags}
                  onChange={(event) => setTags(event.target.value)}
                  placeholder="IFC, tender, revision"
                  className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs rounded-lg border border-border hover:bg-secondary">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] disabled:opacity-60"
                >
                  {isSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {isSaving ? 'Uploading' : 'Save Document'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {previewOpen && selectedDocument && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm" onClick={() => setPreviewOpen(false)}>
          <div className="w-full max-w-6xl bg-card border border-border rounded-lg shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-center justify-between p-5 border-b border-border bg-card">
              <div className="min-w-0">
                <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider truncate">Document Preview</h3>
                <span className="text-[10px] font-semibold text-muted-foreground truncate block">{selectedDocument.name}</span>
              </div>
              <button onClick={() => setPreviewOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="bg-secondary/15 min-h-[420px]">
              {renderPreview()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
