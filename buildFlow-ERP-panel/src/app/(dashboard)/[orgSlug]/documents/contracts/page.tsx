'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { 
  FileText, Upload, Eye, Download, History, Check, X, Search, Share2, Tag, Info, AlertCircle, Trash2
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface DriveFile {
  id: string;
  name: string;
  folder: string;
  size: string;
  date: string;
  version: string;
  tag: string;
  approved: boolean;
}

export default function DrivePage() {
  const [activeFolder, setActiveFolder] = useState('Contracts');
  const [search, setSearch] = useState('');
  const [files, setFiles] = useState<DriveFile[]>([
    { id: '1', name: 'Tower_Core_Slab_Architectural_v2.pdf', folder: 'Drawings', size: '4.8 MB', date: '2026-07-10', version: 'v2.1', tag: 'Draft', approved: false },
    { id: '2', name: 'Steel_Framing_Inspection_Cert.pdf', folder: 'Drawings', size: '1.2 MB', date: '2026-07-12', version: 'v1.0', tag: 'Approved', approved: true },
    { id: '3', name: 'Subcontractor_Agreement_NSW_Metal.pdf', folder: 'Contracts', size: '2.5 MB', date: '2026-07-08', version: 'v1.4', tag: 'Contract', approved: true },
    { id: '4', name: 'Apex_Phase1_BOQ_Final.xlsx', folder: 'BOQ', size: '8.4 MB', date: '2026-07-15', version: 'v3.0', tag: 'BOQ', approved: true },
    { id: '5', name: 'Foundation_Slab_Pouring_Photo.jpg', folder: 'Photos', size: '3.2 MB', date: '2026-07-16', version: 'v1.0', tag: 'Photo', approved: false },
    { id: '6', name: 'Apex_Invoice_July_2026.pdf', folder: 'Invoices', size: '820 KB', date: '2026-07-16', version: 'v1.1', tag: 'Invoice', approved: true },
    { id: '7', name: 'Monthly_Progress_Report_Q2.pdf', folder: 'Reports', size: '5.1 MB', date: '2026-07-14', version: 'v2.0', tag: 'Report', approved: true }
  ]);

  const [selectedFile, setSelectedFile] = useState<DriveFile | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  // Upload fields
  const [newName, setNewName] = useState('');
  const [newFolder, setNewFolder] = useState('Contracts');
  const [newSize, setNewSize] = useState('1.5 MB');
  const [newTag, setNewTag] = useState('Draft');

  const handleUpload = (e: React.FormEvent) => {
    e.preventDefault();
    const newFile: DriveFile = {
      id: 'file_' + Date.now(),
      name: newName,
      folder: newFolder,
      size: newSize,
      date: new Date().toISOString().split('T')[0],
      version: 'v1.0',
      tag: newTag,
      approved: false
    };
    setFiles([newFile, ...files]);
    setModalOpen(false);
  };

  const toggleApproval = (id: string) => {
    setFiles(prev => prev.map(f => f.id === id ? { ...f, approved: !f.approved, tag: !f.approved ? 'Approved' : 'Draft' } : f));
    if (selectedFile && selectedFile.id === id) {
      setSelectedFile(prev => prev ? { ...prev, approved: !prev.approved, tag: !prev.approved ? 'Approved' : 'Draft' } : null);
    }
  };

  const deleteFile = (id: string) => {
    setFiles(prev => prev.filter(f => f.id !== id));
    setSelectedFile(null);
  };

  const filteredFiles = files.filter(f => 
    f.folder === activeFolder && 
    f.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Contracts Document Locker"
        description="Browse files in a Google Drive style manager, upload plans, preview blueprints, track revisions, and share access."
        actions={
          <button 
            onClick={() => { setNewName(''); setNewFolder(activeFolder); setNewTag('Draft'); setModalOpen(true); }}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65] transition-all shadow-md"
          >
            <Upload className="h-4 w-4" />
            <span>Upload Document</span>
          </button>
        }
      />

      <div className="grid gap-6 md:grid-cols-3">
        {/* Files Grid View */}
        <div className="md:col-span-2 p-5 rounded-xl border border-border bg-card shadow-sm flex flex-col h-[520px] overflow-hidden">
          {/* Header & Search */}
          <div className="flex flex-col sm:flex-row justify-between items-center gap-3 border-b border-border pb-3 mb-4">
            <h4 className="text-xs font-black text-foreground uppercase tracking-wider flex items-center gap-1.5">
              <FileText className="h-4.5 w-4.5 text-primary" /> {activeFolder} Directory
            </h4>
            <div className="relative w-full sm:max-w-xs text-xs">
              <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-muted-foreground" />
              <input 
                type="text" 
                placeholder="Search folder files..." 
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 border border-border rounded-lg bg-background focus:outline-none"
              />
            </div>
          </div>

          {/* Files List */}
          <div className="flex-1 overflow-y-auto space-y-2">
            {filteredFiles.length > 0 ? (
              filteredFiles.map((file) => (
                <div 
                  key={file.id}
                  onClick={() => setSelectedFile(file)}
                  className={cn(
                    "p-3 rounded-lg border text-left cursor-pointer transition-all flex items-center justify-between hover:border-primary/20",
                    selectedFile?.id === file.id ? 'border-primary bg-primary/5 shadow-sm' : 'border-border'
                  )}
                >
                  <div className="flex items-center gap-2.5 max-w-[80%]">
                    <FileText className="h-4.5 w-4.5 text-primary shrink-0" />
                    <div className="space-y-0.5">
                      <span className="text-xs font-bold text-foreground block truncate">{file.name}</span>
                      <span className="text-[9px] text-muted-foreground block font-bold">{file.size} &bull; Uploaded {file.date}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={cn(
                      "text-[8px] font-black px-1.5 py-0.5 rounded border uppercase shrink-0",
                      file.tag === 'Approved' || file.approved ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' : 'bg-amber-500/10 text-amber-600 border-amber-500/20'
                    )}>{file.tag}</span>
                  </div>
                </div>
              ))
            ) : (
              <div className="flex flex-col items-center justify-center py-20 text-muted-foreground text-xs space-y-2">
                <FileText className="h-8 w-8 text-muted-foreground/50" />
                <span>No files in this folder matching filters.</span>
              </div>
            )}
          </div>
        </div>

        {/* Selected File Details side-panel */}
        <div className="p-4 rounded-xl border border-border bg-card shadow-sm flex flex-col h-[520px] justify-between text-left">
          {selectedFile ? (
            <div className="flex-1 flex flex-col justify-between h-full space-y-6">
              <div className="space-y-4 overflow-y-auto">
                <div className="border-b border-border pb-3">
                  <h4 className="font-extrabold text-xs text-foreground uppercase tracking-wide truncate">{selectedFile.name}</h4>
                  <span className="text-[10px] text-muted-foreground block font-bold mt-1">Version: {selectedFile.version}</span>
                </div>

                <div className="space-y-3.5 text-xs text-muted-foreground">
                  <div className="flex justify-between">
                    <span>Document Size:</span>
                    <span className="font-semibold text-foreground">{selectedFile.size}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Upload Date:</span>
                    <span className="font-semibold text-foreground">{selectedFile.date}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Approval Status:</span>
                    <span className="font-bold text-foreground">{selectedFile.approved ? 'Approved' : 'Pending Review'}</span>
                  </div>
                </div>

                {/* Revisions History logs */}
                <div className="border-t border-border/80 pt-3 space-y-2">
                  <span className="text-[9px] font-bold text-muted-foreground uppercase flex items-center gap-1"><History className="h-3.5 w-3.5" /> Revision History</span>
                  <div className="p-2 border border-border rounded-lg bg-secondary/15 space-y-1 text-[10px]">
                    <div className="flex justify-between font-bold text-foreground">
                      <span>{selectedFile.version}</span>
                      <span>Current</span>
                    </div>
                    <span className="text-muted-foreground block">Uploaded by Administrator on {selectedFile.date}</span>
                  </div>
                </div>
              </div>

              {/* Actions Grid footer */}
              <div className="border-t border-border/80 pt-3 space-y-2 text-[10px] font-bold">
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={() => setPreviewOpen(true)} className="flex items-center justify-center gap-1 py-1.5 rounded border border-border bg-background hover:bg-secondary text-primary transition-all shadow-sm">
                    <Eye className="h-3.5 w-3.5" /> Preview
                  </button>
                  <button onClick={() => alert('Downloading file via secure SSL hook...')} className="flex items-center justify-center gap-1 py-1.5 rounded border border-border bg-background hover:bg-secondary text-primary transition-all shadow-sm">
                    <Download className="h-3.5 w-3.5" /> Download
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={() => setShareOpen(true)} className="flex items-center justify-center gap-1 py-1.5 rounded border border-border bg-background hover:bg-secondary text-primary transition-all shadow-sm">
                    <Share2 className="h-3.5 w-3.5" /> Share
                  </button>
                  <button onClick={() => toggleApproval(selectedFile.id)} className={cn("flex items-center justify-center gap-1 py-1.5 rounded border transition-all text-white shadow-sm", selectedFile.approved ? 'bg-amber-600 hover:bg-amber-700 border-amber-500' : 'bg-emerald-600 hover:bg-emerald-700 border-emerald-500')}>
                    {selectedFile.approved ? <X className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />}
                    {selectedFile.approved ? 'Revoke App.' : 'Approve'}
                  </button>
                </div>
                <button onClick={() => deleteFile(selectedFile.id)} className="w-full py-1.5 rounded border border-red-500/20 bg-red-500/10 hover:bg-red-500/15 text-red-600 transition-all flex items-center justify-center gap-1 shadow-sm mt-1">
                  <Trash2 className="h-3.5 w-3.5" /> Delete Document
                </button>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center text-muted-foreground text-xs space-y-1.5">
              <Info className="h-6 w-6 text-muted-foreground/60" />
              <span>Select a file from the folder to review detailed revision metrics and management actions.</span>
            </div>
          )}
        </div>
      </div>

      {/* Upload File Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-border bg-card">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider">Upload New Document</h3>
              <button onClick={() => setModalOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground"><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={handleUpload} className="p-5 space-y-4 text-left">
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">File Name (with extension)</label>
                <input type="text" value={newName} placeholder="Architectural_Draft_v1.pdf" onChange={e => setNewName(e.target.value)} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background text-foreground focus:outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">Destination Folder</label>
                  <select value={newFolder} onChange={e => setNewFolder(e.target.value)} className="w-full px-2 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none">
                    <option value="Projects">Projects</option>
                    <option value="Contracts">Contracts</option>
                    <option value="BOQ">BOQ</option>
                    <option value="Drawings">Drawings</option>
                    <option value="Photos">Photos</option>
                    <option value="Invoices">Invoices</option>
                    <option value="Reports">Reports</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">File Tag / Classification</label>
                  <select value={newTag} onChange={e => setNewTag(e.target.value)} className="w-full px-2 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none">
                    <option value="Draft">Draft</option>
                    <option value="Contract">Contract</option>
                    <option value="Approved">Approved</option>
                    <option value="Photo">Photo</option>
                    <option value="Invoice">Invoice</option>
                    <option value="Report">Report</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase">Simulated File Size</label>
                <input type="text" value={newSize} onChange={e => setNewSize(e.target.value)} required className="w-full px-3 py-2 mt-1.5 text-xs rounded-md border border-border bg-background focus:outline-none" />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs rounded-lg border border-border hover:bg-secondary">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65]">Upload File</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Preview Lightbox Modal */}
      {previewOpen && selectedFile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm" onClick={() => setPreviewOpen(false)}>
          <div className="w-full max-w-3xl bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between p-5 border-b border-border bg-card">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider">Document Preview: {selectedFile.name}</h3>
              <button onClick={() => setPreviewOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground"><X className="h-4 w-4" /></button>
            </div>
            <div className="p-10 bg-secondary/15 min-h-[360px] flex flex-col items-center justify-center text-center space-y-4">
              <FileText className="h-16 w-16 text-primary animate-pulse" />
              <div className="space-y-1.5 max-w-md">
                <h4 className="text-sm font-bold text-foreground">{selectedFile.name}</h4>
                <p className="text-xs text-muted-foreground">Secure layout preview panel showing a simulated PDF/CAD drawing layout sheet for version {selectedFile.version}. Size: {selectedFile.size}.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Share Link Modal */}
      {shareOpen && selectedFile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-200">
            <div className="flex items-center justify-between p-5 border-b border-border bg-card">
              <h3 className="text-sm font-extrabold text-foreground uppercase tracking-wider">Share Collaboration Link</h3>
              <button onClick={() => setShareOpen(false)} className="p-1 rounded-md hover:bg-secondary text-muted-foreground"><X className="h-4 w-4" /></button>
            </div>
            <div className="p-5 space-y-4 text-left text-xs">
              <p className="text-muted-foreground">Generate a secure shareable link for partners or subcontractors to view or edit this file:</p>
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase block mb-1.5">Collaboration Access Link</label>
                <input 
                  type="text" 
                  readOnly 
                  value={'https://buildflow.com/share/secure/' + selectedFile.id}
                  className="w-full px-3 py-2 text-xs rounded border border-border bg-secondary/35 text-foreground focus:outline-none"
                />
              </div>
              <div className="flex justify-end pt-2">
                <button 
                  onClick={() => { alert('Link successfully copied to clipboard!'); setShareOpen(false); }}
                  className="px-4 py-2 text-xs font-bold rounded-lg bg-[#0F4C81] text-white hover:bg-[#0C3B65]"
                >
                  Copy Link
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}