'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { formatCurrency } from '@/lib/utils';
import { 
  FileText, Calendar, DollarSign, Download, Eye, ShieldCheck, CheckCircle2, Info
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface TenderItem {
  id: string;
  authority: string;
  reference: string;
  bidValue: number;
  submissionDate: string;
  status: 'DRAFT' | 'SUBMITTED' | 'SHORTLISTED' | 'WON' | 'REJECTED';
  documents: string[];
}

export default function TenderPage() {
  const [tenders] = useState<TenderItem[]>([
    {
      id: '1',
      authority: 'NSW Transit Authority',
      reference: 'NSW-TEN-2026-902',
      bidValue: 12000000,
      submissionDate: '2026-08-01',
      status: 'SUBMITTED',
      documents: ['RFP_Technical_Brief.pdf', 'NSW_Security_Bond_Signed.pdf'],
    },
    {
      id: '2',
      authority: 'City Development Council',
      reference: 'CDC-TEN-4011',
      bidValue: 4800000,
      submissionDate: '2026-07-28',
      status: 'SHORTLISTED',
      documents: ['Council_Estimation_V1.pdf'],
    }
  ]);

  return (
    <div className="space-y-6 text-left animate-in fade-in duration-300">
      <PageHeader
        title="Tender & Bid Submissions Board"
        description="Verify submission target dates, attached RFP documents, bid estimation values, and shortlisting status."
      />

      <div className="grid gap-6 md:grid-cols-2">
        {tenders.map((t) => (
          <div key={t.id} className="p-5 rounded-xl border border-border bg-card shadow-sm flex flex-col space-y-4 hover:border-primary/20 transition-all">
            <div className="flex items-start justify-between border-b border-border pb-3">
              <div className="space-y-1">
                <h4 className="font-extrabold text-xs text-foreground uppercase tracking-wide">{t.authority}</h4>
                <span className="text-[10px] text-muted-foreground block">Ref: {t.reference}</span>
              </div>
              <span className={cn(
                "text-[8px] font-black px-1.5 py-0.5 rounded border uppercase",
                t.status === 'WON' ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' :
                t.status === 'SHORTLISTED' ? 'bg-purple-500/10 text-purple-600 border-purple-500/20' :
                t.status === 'SUBMITTED' ? 'bg-blue-500/10 text-blue-600 border-blue-500/20' :
                'bg-secondary border-border text-muted-foreground'
              )}>{t.status}</span>
            </div>

            <div className="text-xs space-y-2.5 text-muted-foreground flex-1">
              <div className="flex justify-between">
                <span>Submission Target:</span>
                <span className="font-semibold text-foreground flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> {t.submissionDate}</span>
              </div>
              <div className="flex justify-between">
                <span>Proposed Bid Value:</span>
                <span className="font-black text-foreground">{formatCurrency(t.bidValue)}</span>
              </div>

              {/* Attachments checklist */}
              <div className="pt-2 border-t border-border/80">
                <span className="text-[9px] font-bold text-muted-foreground uppercase block mb-1.5 flex items-center gap-1"><FileText className="h-3.5 w-3.5" /> Bid Documents</span>
                <div className="space-y-1.5">
                  {t.documents.map((doc, idx) => (
                    <div key={idx} className="p-2 border border-border rounded bg-secondary/15 flex items-center justify-between text-[10px]">
                      <span className="truncate">{doc}</span>
                      <button onClick={() => alert(`Downloading ${doc}...`)} className="p-0.5 rounded hover:bg-secondary text-primary transition-all"><Download className="h-3.5 w-3.5" /></button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-border/80 flex justify-end">
              <button 
                onClick={() => alert(`Opening technical specification review console for Ref ${t.reference}`)}
                className="px-3.5 py-1.5 rounded-lg border border-border bg-background hover:bg-secondary text-[10px] font-bold flex items-center gap-1 shadow-sm transition-all"
              >
                <Eye className="h-3.5 w-3.5" /> View Proposal Details
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
