import { DocumentDesk } from '@/components/documents/document-desk';

export default function BoqFilesPage() {
  return (
    <DocumentDesk
      title="BOQ Files"
      description="Store BOQ sheets, quantity attachments, rate revisions, and tender-ready cost files."
      documentType="BOQ"
      defaultCategory="BOQ"
      uploadLabel="Upload BOQ File"
    />
  );
}
