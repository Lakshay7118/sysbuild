import { DocumentDesk } from '@/components/documents/document-desk';

export default function DrawingsPage() {
  return (
    <DocumentDesk
      title="Drawings"
      description="Manage architectural, structural, and blueprint revisions linked to live projects."
      documentType="DRAWING"
      defaultCategory="Drawings"
      uploadLabel="Upload Drawing"
    />
  );
}
