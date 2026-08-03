import { DocumentDesk } from '@/components/documents/document-desk';

export default function SitePhotosPage() {
  return (
    <DocumentDesk
      title="Site Photos"
      description="Track site progress photos, inspection evidence, safety snapshots, and handover images."
      documentType="PHOTO"
      defaultCategory="Site Photos"
      uploadLabel="Upload Photo"
    />
  );
}
