import { DocumentDesk } from '@/components/documents/document-desk';

export default function ContractsPage() {
  return (
    <DocumentDesk
      title="Contracts"
      description="Store signed contracts, subcontractor agreements, amendments, and legal approvals."
      documentType="CONTRACT"
      defaultCategory="Contracts"
      uploadLabel="Upload Contract"
    />
  );
}
