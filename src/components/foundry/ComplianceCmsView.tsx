'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FileCheck2, Search, Upload, Plus } from 'lucide-react';
import { useSession } from '@/components/SessionProvider';
import { useNotifications } from '@/components/notifications/NotificationsProvider';
import { apiGet, apiPost } from '@/lib/apiClient';
import { authHeaders } from '@/lib/appwrite';
import { SlidePanel } from '@/components/ui/SlidePanel';
import type { ComplianceDoc } from '@/lib/types';

export function ComplianceCmsView() {
  const { workspace } = useSession();
  const { pushToast } = useNotifications();
  const [docs, setDocs] = useState<ComplianceDoc[]>([]);
  const [query, setQuery] = useState('');
  const [openAdd, setOpenAdd] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState({ title: '', category: 'SOP', version: 'v1.0', tags: 'safety,iso', ocrText: '', fileId: '', fileName: '' });

  const load = useCallback(async () => {
    if (!workspace?.$id) return;
    const res = await apiGet<{ docs: ComplianceDoc[] }>(`/api/compliance?workspaceId=${encodeURIComponent(workspace.$id)}`);
    setDocs(res.docs || []);
  }, [workspace?.$id]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return docs;
    return docs.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.category.toLowerCase().includes(q) ||
        (d.ocrText || '').toLowerCase().includes(q) ||
        (d.tags || '').toLowerCase().includes(q)
    );
  }, [docs, query]);

  const onFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('bucket', 'foundry_docs');
      const res = await fetch('/api/storage/upload', { method: 'POST', headers: await authHeaders(), body: fd });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Upload failed');
      setForm((prev) => ({ ...prev, fileId: d.fileId, fileName: d.fileName }));
      pushToast({ title: 'Uploaded to Appwrite foundry_docs', message: d.fileName, tone: 'success' });
    } catch (err) {
      pushToast({ title: 'File upload failed', message: err instanceof Error ? err.message : '', tone: 'error' });
    } finally {
      setUploading(false);
    }
  };

  const createDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspace?.$id) return;
    await apiPost('/api/compliance', { workspaceId: workspace.$id, ...form });
    pushToast({ title: 'Compliance Document Archived', tone: 'success' });
    setOpenAdd(false);
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Full-text OCR search across SOPs, MSDS, ISO & EPA audits..."
            className="w-full h-9 pl-9 pr-3 rounded-xl border border-border bg-card text-xs"
          />
        </div>
        <button onClick={() => setOpenAdd(true)} className="px-4 py-2 rounded-xl gradient-primary text-xs font-semibold inline-flex items-center gap-1.5">
          <Plus className="w-3.5 h-3.5" /> Archive Compliance File
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((d) => (
          <div key={d.$id} className="rounded-2xl border border-border bg-card p-5 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-mono font-bold text-primary">{d.docCode} · {d.version}</span>
              <span className="px-2 py-0.5 rounded bg-muted text-[10px] font-bold uppercase">{d.category}</span>
            </div>
            <h3 className="text-sm font-bold text-foreground inline-flex items-start gap-1.5">
              <FileCheck2 className="w-4 h-4 text-primary shrink-0 mt-0.5" /> {d.title}
            </h3>
            <p className="text-muted-foreground bg-background border border-border rounded-lg p-2.5 line-clamp-3 font-mono text-[11px]">
              OCR: {d.ocrText || 'Indexed PDF ready for regulatory audit.'}
            </p>
            <div className="flex flex-wrap gap-1">
              {(d.tags || '').split(',').filter(Boolean).map((tag) => (
                <span key={tag} className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-semibold">
                  #{tag.trim()}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>

      <SlidePanel open={openAdd} onClose={() => setOpenAdd(false)} title="Archive Versioned Compliance Document">
        <form onSubmit={createDoc} className="space-y-3 text-xs">
          <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Document Title" className="w-full h-9 px-3 rounded-lg border border-border bg-background" />
          <div className="grid grid-cols-2 gap-3">
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="h-9 px-3 rounded-lg border border-border bg-background">
              <option>SOP</option><option>MSDS</option><option>Safety Inspection</option><option>Emissions Report</option><option>ISO Certificate</option><option>Regulatory Audit</option>
            </select>
            <input value={form.version} onChange={(e) => setForm({ ...form, version: e.target.value })} placeholder="Version (v1.0)" className="h-9 px-3 rounded-lg border border-border bg-background" />
          </div>
          <label className="flex items-center gap-2 p-3 rounded-xl border border-dashed border-border cursor-pointer hover:border-primary/40">
            <Upload className="w-4 h-4 text-primary" />
            <span>{uploading ? 'Uploading to Appwrite Storage...' : form.fileName || 'Attach PDF / Scan (foundry_docs bucket)'}</span>
            <input type="file" onChange={onFilePick} className="hidden" />
          </label>
          <textarea value={form.ocrText} onChange={(e) => setForm({ ...form, ocrText: e.target.value })} rows={4} placeholder="OCR extracted text / compliance summary..." className="w-full p-3 rounded-lg border border-border bg-background" />
          <input value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} placeholder="Comma-separated tags" className="w-full h-9 px-3 rounded-lg border border-border bg-background" />
          <button type="submit" className="w-full h-10 rounded-xl gradient-primary font-semibold">Save to Compliance Vault</button>
        </form>
      </SlidePanel>
    </div>
  );
}
