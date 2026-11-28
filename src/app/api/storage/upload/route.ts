import { NextRequest, NextResponse } from 'next/server';
import { InputFile } from 'node-appwrite/file';
import { DOCS_BUCKET_ID, DISPATCH_BUCKET_ID, getAdminServices } from '@/lib/appwriteServer';
import { resolveApiCaller } from '@/lib/api/auth';

export async function POST(req: NextRequest) {
  const caller = await resolveApiCaller(req, { label: 'api/storage/upload' });
  if (!caller) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const form = await req.formData();
    const file = form.get('file') as File | null;
    const bucket = String(form.get('bucket') || DOCS_BUCKET_ID);
    const allowedBuckets = new Set([DOCS_BUCKET_ID, DISPATCH_BUCKET_ID, 'avatars']);
    if (!file || !allowedBuckets.has(bucket)) {
      return NextResponse.json({ error: 'Invalid file or bucket' }, { status: 400 });
    }

    const buf = Buffer.from(await file.arrayBuffer());
    const { storage, ID } = getAdminServices();
    const created = await storage.createFile({
      bucketId: bucket,
      fileId: ID.unique(),
      file: InputFile.fromBuffer(buf, file.name),
    });

    return NextResponse.json({ fileId: created.$id, fileName: created.name, bucketId: bucket }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Upload failed' }, { status: 500 });
  }
}
