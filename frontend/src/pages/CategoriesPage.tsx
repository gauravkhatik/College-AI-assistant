import { FolderOpen, Plus, Trash2 } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { api, errorMessage } from "../services/api";
import type { Category } from "../types";

export function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  async function load() {
    try { const { data } = await api.get<Category[]>("/documents/categories"); setCategories(data); }
    catch (e) { setError(errorMessage(e)); }
  }
  useEffect(() => { void load(); }, []);

  async function add(event: FormEvent) {
    event.preventDefault(); setError("");
    try {
      const { data } = await api.post<Category>("/documents/categories", { name });
      setCategories((items) => [...items, data].sort((a, b) => a.name.localeCompare(b.name)));
      setName("");
    } catch (e) { setError(errorMessage(e)); }
  }

  async function remove(category: Category) {
    if (!window.confirm(`Delete category "${category.name}"?`)) return;
    setError("");
    try { await api.delete(`/documents/categories/${category.id}`); setCategories((items) => items.filter((item) => item.id !== category.id)); }
    catch (e) { setError(errorMessage(e)); }
  }

  return <div className="mx-auto max-w-4xl">
    <div className="mb-7"><p className="text-sm font-medium text-brand">Organize knowledge</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-ink">Document categories</h1><p className="mt-2 text-sm text-muted">Group college PDFs by subject so they’re easier to maintain.</p></div>
    {error && <div role="alert" className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
    <form onSubmit={add} className="mb-5 flex flex-col gap-3 rounded-2xl border border-line bg-white p-5 shadow-sm sm:flex-row">
      <input value={name} onChange={(event) => setName(event.target.value)} maxLength={100} minLength={2} required placeholder="e.g. Transport and Commute" className="field flex-1" />
      <button className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white hover:bg-brand-dark"><Plus size={16} />Add category</button>
    </form>
    <section className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
      <div className="border-b border-line px-5 py-4"><h2 className="font-bold text-ink">All categories <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-500">{categories.length}</span></h2></div>
      <div className="divide-y divide-line">
        {categories.map((category) => <div key={category.id} className="flex items-center justify-between px-5 py-4"><div className="flex items-center gap-3"><div className="grid h-9 w-9 place-items-center rounded-lg bg-indigo-50 text-brand"><FolderOpen size={17} /></div><span className="text-sm font-medium text-ink">{category.name}</span></div><button onClick={() => void remove(category)} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600" title="Delete category"><Trash2 size={15} /></button></div>)}
        {!categories.length && <div className="px-5 py-12 text-center text-sm text-muted">No categories found.</div>}
      </div>
      <div className="border-t border-line bg-slate-50/60 px-5 py-3 text-xs text-muted">Categories containing documents cannot be removed.</div>
    </section>
  </div>;
}
