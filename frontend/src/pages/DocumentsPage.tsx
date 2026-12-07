import { CheckCircle2, FileText, LoaderCircle, Plus, RefreshCw, Trash2, UploadCloud, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { api, errorMessage } from "../services/api";
import type { Category, DocumentItem } from "../types";

export function DocumentsPage() {
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryId, setCategoryId] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [actionId, setActionId] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function load() {
    try {
      const [docs, cats] = await Promise.all([api.get<DocumentItem[]>("/documents"), api.get<Category[]>("/documents/categories")]);
      setDocuments(docs.data);
      setCategories(cats.data);
      if (!categoryId && cats.data.length) setCategoryId(String(cats.data[0].id));
    } catch (e) { setError(errorMessage(e)); }
  }
  useEffect(() => { void load(); }, []);

  async function upload(event: FormEvent) {
    event.preventDefault();
    if (!file || !categoryId) return;
    setBusy(true); setError(""); setNotice("");
    const body = new FormData();
    body.append("file", file);
    body.append("category_id", categoryId);
    try {
      await api.post("/documents/upload", body, { headers: { "Content-Type": "multipart/form-data" } });
      setNotice("PDF uploaded. Processing status is shown in the document list.");
      setFile(null);
      if (inputRef.current) inputRef.current.value = "";
      await load();
    } catch (e) { setError(errorMessage(e)); }
    finally { setBusy(false); }
  }

  async function remove(document: DocumentItem) {
    if (!window.confirm(`Delete "${document.filename}" and its indexed content?`)) return;
    setActionId(document.id); setError("");
    try { await api.delete(`/documents/${document.id}`); setDocuments((items) => items.filter((item) => item.id !== document.id)); }
    catch (e) { setError(errorMessage(e)); }
    finally { setActionId(null); }
  }

  async function reprocess(document: DocumentItem) {
    setActionId(document.id); setError("");
    try {
      const { data } = await api.post<DocumentItem>(`/documents/${document.id}/reprocess`);
      setDocuments((items) => items.map((item) => item.id === document.id ? data : item));
    } catch (e) { setError(errorMessage(e)); }
    finally { setActionId(null); }
  }

  const statusStyles = {
    processed: "bg-emerald-50 text-emerald-700",
    processing: "bg-blue-50 text-blue-700",
    failed: "bg-red-50 text-red-700"
  };

  return <div>
    <div className="mb-7"><p className="text-sm font-medium text-brand">Knowledge library</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-ink">Documents</h1><p className="mt-2 text-sm text-muted">Upload and maintain the official documents used for student answers.</p></div>
    {error && <div role="alert" className="mb-4 flex items-start justify-between gap-3 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{error}<button onClick={() => setError("")} aria-label="Dismiss error"><X size={15} /></button></div>}
    {notice && <div role="status" className="mb-4 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</div>}
    <form onSubmit={upload} className="mb-7 rounded-2xl border border-line bg-white p-5 shadow-sm md:p-6">
      <div className="mb-4 flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-50 text-brand"><UploadCloud size={20} /></div><div><h2 className="font-bold text-ink">Upload a college PDF</h2><p className="mt-1 text-xs text-muted">PDF only · Up to 20 MB · Duplicate files are blocked</p></div></div>
      <div className="grid gap-3 md:grid-cols-[1fr_260px_auto]">
        <label className="flex min-h-[48px] cursor-pointer items-center gap-3 rounded-xl border border-dashed border-slate-300 px-4 text-sm text-slate-600 hover:border-brand/50">
          <FileText size={17} className="shrink-0 text-slate-400" /><span className="truncate">{file ? file.name : "Choose a PDF document"}</span>
          <input ref={inputRef} type="file" accept="application/pdf,.pdf" className="sr-only" onChange={(event) => setFile(event.target.files?.[0] || null)} />
        </label>
        <select value={categoryId} onChange={(event) => setCategoryId(event.target.value)} required className="field">
          <option value="" disabled>Select category</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
        </select>
        <button disabled={!file || !categoryId || busy} className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-50">{busy ? <LoaderCircle size={16} className="animate-spin" /> : <Plus size={16} />}{busy ? "Uploading…" : "Upload PDF"}</button>
      </div>
    </form>
    <section className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-line px-5 py-4"><div><h2 className="font-bold text-ink">Uploaded documents <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-500">{documents.length}</span></h2><p className="mt-1 text-xs text-muted">Status, source pages and document actions</p></div><button onClick={() => void load()} className="rounded-lg p-2 text-muted hover:bg-slate-50" title="Refresh"><RefreshCw size={16} /></button></div>
      {documents.length === 0 ? <div className="px-5 py-14 text-center"><FileText size={26} className="mx-auto text-slate-300" /><p className="mt-3 text-sm font-medium text-slate-600">No documents yet</p><p className="mt-1 text-xs text-muted">Upload official college documents to build your knowledge base.</p></div> :
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3">Document</th><th className="px-4 py-3">Category</th><th className="px-4 py-3">Pages</th><th className="px-4 py-3">Uploaded</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Actions</th></tr></thead>
          <tbody className="divide-y divide-line">
            {documents.map((document) => <tr key={document.id} className="hover:bg-slate-50/50">
              <td className="px-5 py-4"><div className="flex max-w-[280px] items-center gap-3"><div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-red-50 text-red-500"><FileText size={17} /></div><div className="min-w-0"><div className="truncate font-semibold text-ink">{document.filename}</div>{document.error_message && <div className="mt-1 max-w-[260px] truncate text-xs text-red-600" title={document.error_message}>{document.error_message}</div>}</div></div></td>
              <td className="px-4 py-4 text-slate-600">{document.category.name}</td>
              <td className="px-4 py-4 text-slate-600">{document.page_count ?? "—"}</td>
              <td className="px-4 py-4 text-xs text-muted">{new Date(document.created_at).toLocaleDateString()}</td>
              <td className="px-4 py-4"><span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyles[document.status]}`}>{document.status === "processed" ? <CheckCircle2 size={13} /> : document.status === "processing" ? <LoaderCircle size={13} className="animate-spin" /> : <X size={13} />}{document.status}</span></td>
              <td className="px-4 py-4"><div className="flex justify-end gap-1">{document.status !== "processed" && <button disabled={actionId === document.id} onClick={() => void reprocess(document)} className="rounded-lg p-2 text-slate-400 hover:bg-indigo-50 hover:text-brand disabled:opacity-50" title="Reprocess"><RefreshCw size={15} /></button>}<button disabled={actionId === document.id} onClick={() => void remove(document)} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50" title="Delete"><Trash2 size={15} /></button></div></td>
            </tr>)}
          </tbody>
        </table>
      </div>}
    </section>
  </div>;
}
