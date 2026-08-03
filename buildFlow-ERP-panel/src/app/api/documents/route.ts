import { NextRequest } from 'next/server';
import { proxyDocuments } from './_proxy';

export async function GET(request: NextRequest) {
  return proxyDocuments(request, 'documents');
}

export async function POST(request: NextRequest) {
  return proxyDocuments(request, 'documents');
}
