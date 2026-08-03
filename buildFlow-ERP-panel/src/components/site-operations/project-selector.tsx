'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useSiteOpsProjectStore } from '@/store/siteOpsProject.store';
import { 
  Building2, Search, ChevronDown, Check, X, Layers, MapPin
} from 'lucide-react';
import { cn } from '@/lib/utils';

export function SiteOpsProjectSelector() {
  const { selectedProjectId, setSelectedProjectId, setProjects, projects, getSelectedProject } = useSiteOpsProjectStore();
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const [isLoadingProjects, setIsLoadingProjects] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const currentProject = getSelectedProject();
  const isAllProjects = selectedProjectId === 'ALL';

  useEffect(() => {
    let cancelled = false;

    async function loadProjects() {
      try {
        setIsLoadingProjects(true);
        const res = await fetch('/api/projects', { cache: 'no-store' });
        const json = await res.json();
        const rows = Array.isArray(json?.data?.data)
          ? json.data.data
          : Array.isArray(json?.data)
            ? json.data
            : [];

        if (!cancelled) {
          setProjects(rows.map((project: any) => ({
            id: project.id,
            name: project.name || 'Untitled Project',
            code: project.code || 'PRJ',
            location: project.location || 'Site location not set',
            status: project.status || 'ACTIVE',
          })));
        }
      } catch (error) {
        console.error('Failed to load site operations projects', error);
      } finally {
        if (!cancelled) setIsLoadingProjects(false);
      }
    }

    loadProjects();
    return () => {
      cancelled = true;
    };
  }, [setProjects]);

  const filteredProjects = projects.filter((p) =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.location.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Focus search input when dropdown opens
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
      setHighlightedIndex(0);
    } else {
      setSearchQuery('');
    }
  }, [isOpen]);

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) {
      if (e.key === 'Enter' || e.key === 'ArrowDown' || e.key === ' ') {
        setIsOpen(true);
        e.preventDefault();
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev + 1) % filteredProjects.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev - 1 + filteredProjects.length) % filteredProjects.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredProjects[highlightedIndex]) {
        setSelectedProjectId(filteredProjects[highlightedIndex].id);
        setIsOpen(false);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  return (
    <div className="relative inline-block text-left z-30" ref={dropdownRef}>
      {/* Selector Trigger Button */}
      <div className="flex items-center gap-2 flex-wrap">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          onKeyDown={handleKeyDown}
          className={cn(
            "flex items-center justify-between gap-3 px-3 py-2 text-xs font-bold rounded-lg border transition-all shadow-sm select-none cursor-pointer",
            isAllProjects 
              ? "bg-card border-border text-foreground hover:bg-secondary/40" 
              : "bg-[#0F4C81]/10 border-[#0F4C81]/30 text-[#0F4C81] dark:text-blue-400 hover:bg-[#0F4C81]/15"
          )}
        >
          <div className="flex items-center gap-2 text-left truncate">
            <Building2 className={cn("h-4 w-4 shrink-0", isAllProjects ? "text-primary" : "text-[#0F4C81] dark:text-blue-400")} />
            <div className="flex flex-col truncate">
              <span className="text-[9px] text-muted-foreground font-bold uppercase tracking-wider leading-tight">
                Active Project Scope
              </span>
              <span className="truncate font-extrabold text-xs">
                {currentProject.name}
              </span>
            </div>
          </div>
          <ChevronDown className={cn("h-3.5 w-3.5 text-muted-foreground transition-transform duration-200 shrink-0", isOpen && "rotate-180")} />
        </button>

        {/* Clear selection button (if a specific project is selected) */}
        {!isAllProjects && (
          <button
            type="button"
            onClick={() => setSelectedProjectId('ALL')}
            className="p-1.5 rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground hover:bg-secondary transition-all cursor-pointer"
            title="Reset to All Projects"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}

        {/* Status Chip */}
        <span className={cn(
          "text-[9px] font-black px-2.5 py-1 rounded-full border uppercase tracking-wider flex items-center gap-1",
          isAllProjects
            ? "bg-secondary border-border text-muted-foreground"
            : "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
        )}>
          <Layers className="h-3 w-3" />
          {isAllProjects ? 'All Projects View' : `Filtered: ${currentProject.code}`}
        </span>
      </div>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute left-0 mt-2 w-72 bg-card border border-border rounded-xl shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-150 z-50 text-left">
          {/* Search Header */}
          <div className="p-3 border-b border-border bg-secondary/20">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
              <input
                ref={inputRef}
                type="text"
                placeholder="Search project by name or code..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-[#0F4C81]"
              />
            </div>
          </div>

          {/* Projects List */}
          <div className="max-h-60 overflow-y-auto p-1.5 space-y-1">
            {filteredProjects.length === 0 ? (
              <div className="p-4 text-center text-xs text-muted-foreground italic">
                {isLoadingProjects ? 'Loading projects...' : 'No matching projects found'}
              </div>
            ) : (
              filteredProjects.map((p, idx) => {
                const isSelected = p.id === selectedProjectId;
                const isHighlighted = idx === highlightedIndex;

                return (
                  <div
                    key={p.id}
                    onClick={() => {
                      setSelectedProjectId(p.id);
                      setIsOpen(false);
                    }}
                    onMouseEnter={() => setHighlightedIndex(idx)}
                    className={cn(
                      "p-2.5 rounded-lg text-xs cursor-pointer transition-all flex items-center justify-between select-none",
                      isSelected
                        ? "bg-[#0F4C81] text-white font-bold"
                        : isHighlighted
                        ? "bg-secondary/60 text-foreground"
                        : "hover:bg-secondary/40 text-foreground"
                    )}
                  >
                    <div className="space-y-0.5 max-w-[85%]">
                      <div className="flex items-center gap-1.5">
                        <span className="font-extrabold truncate">{p.name}</span>
                        {p.code !== 'ALL' && (
                          <span className={cn(
                            "text-[8px] font-black px-1.5 py-0.2 rounded border uppercase",
                            isSelected ? "bg-white/20 text-white border-white/30" : "bg-secondary border-border text-muted-foreground"
                          )}>
                            {p.code}
                          </span>
                        )}
                      </div>
                      <span className={cn(
                        "text-[9.5px] block truncate flex items-center gap-1",
                        isSelected ? "text-white/80" : "text-muted-foreground"
                      )}>
                        <MapPin className="h-3 w-3 shrink-0" /> {p.location}
                      </span>
                    </div>

                    {isSelected && <Check className="h-4 w-4 shrink-0 text-white" />}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
