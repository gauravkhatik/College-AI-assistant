import { AlertCircle, ArrowRight, BookOpenCheck, CircleHelp, FileText, Layers3, MessageSquare, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, errorMessage } from "../services/api";
import type { DashboardStats } from "../types";

const initial: DashboardStats = { total_documents: 0, total_categories: 0, processed_documents: 0, failed_documents: 0, total_questions: 0, popular_questions: [] };

export function AdminDashboardPage() {
  const [stats, setStats] = useState(initial);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get<DashboardStats>("/admin/dashboard/stats").then(({ data }) => setStats(data)).catch((e: unknown) => setError(errorMessage(e)));
  }, []);

  const cards = [
    { label: "Uploaded documents", value: stats.total_documents, icon: FileText, color: "bg-indigo-50 text-brand", note: `${stats.processed_documents} processed` },
    { label: "Categories", value: stats.total_categories, icon: Layers3, color: "bg-violet-50 text-violet-600", note: "Knowledge areas" },
    { label: "Processing issues", value: stats.failed_documents, icon: AlertCircle, color: "bg-amber-50 text-amber-600", note: "Failed documents" },
    { label: "Student questions", value: stats.total_questions, icon: MessageSquare, color: "bg-emerald-50 text-emerald-600", note: "Across conversations" }
  ];

  return <div>
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div><p className="text-sm font-medium text-brand">College knowledge hub</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-ink">Dashboard overview</h1><p className="mt-2 text-sm text-muted">Manage the information that powers student answers.</p></div>
      <Link to="/admin/documents" className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-dark"><FileText size={16} />Manage documents</Link>
    </div>
    {error && <div role="alert" className="mb-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map(({ label, value, icon: Icon, color, note }) => <div key={label} className="rounded-2xl border border-line bg-white p-5 shadow-sm">
        <div className="flex items-start justify-between"><div className={`grid h-10 w-10 place-items-center rounded-xl ${color}`}><Icon size={19} /></div><span className="text-xs text-muted">All time</span></div>
        <div className="mt-5 text-3xl font-bold tracking-tight text-ink">{value}</div><div className="mt-1 text-sm font-medium text-slate-600">{label}</div><div className="mt-3 text-xs text-muted">{note}</div>
      </div>)}
    </div>
    <div className="mt-6 grid gap-5 xl:grid-cols-[1.4fr_.8fr]">
      <section className="rounded-2xl border border-line bg-white p-5 shadow-sm md:p-6">
        <div className="flex items-start justify-between"><div><h2 className="font-bold text-ink">Frequently asked questions</h2><p className="mt-1 text-xs text-muted">What students are searching for most</p></div><div className="grid h-9 w-9 place-items-center rounded-xl bg-slate-50 text-muted"><CircleHelp size={18} /></div></div>
        {stats.popular_questions.length ? <div className="mt-5 divide-y divide-line">
          {stats.popular_questions.map((item, index) => <div key={item.question} className="flex items-center justify-between gap-4 py-3.5">
            <div className="flex min-w-0 items-center gap-3"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-slate-50 text-xs font-bold text-slate-500">{index + 1}</span><span className="truncate text-sm text-slate-700">{item.question}</span></div>
            <span className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-brand">{item.count} {item.count === 1 ? "ask" : "asks"}</span>
          </div>)}
        </div> : <div className="mt-5 rounded-xl bg-slate-50 px-4 py-8 text-center text-sm text-muted">Student questions will appear here as the assistant is used.</div>}
      </section>
      <section className="rounded-2xl border border-line bg-white p-5 shadow-sm md:p-6">
        <div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-600"><ShieldCheck size={20} /></div><div><h2 className="font-bold text-ink">Knowledge base health</h2><p className="mt-1 text-xs text-muted">Document ingestion status</p></div></div>
        <div className="mt-6 space-y-4">
          <div className="flex justify-between text-sm"><span className="text-slate-600">Successfully processed</span><strong className="text-ink">{stats.processed_documents}</strong></div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${stats.total_documents ? Math.min(100, stats.processed_documents / stats.total_documents * 100) : 0}%` }} /></div>
          <div className="flex justify-between text-sm"><span className="text-slate-600">Needs attention</span><strong className={stats.failed_documents ? "text-amber-600" : "text-ink"}>{stats.failed_documents}</strong></div>
          <div className="border-t border-line pt-4 text-xs leading-5 text-muted">Only successfully processed document passages are considered when answering students.</div>
        </div>
        <Link to="/admin/documents" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-brand hover:text-brand-dark">Review documents <ArrowRight size={15} /></Link>
      </section>
    </div>
    <div className="mt-6 flex items-start gap-3 rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4">
      <BookOpenCheck size={19} className="mt-0.5 shrink-0 text-brand" />
      <div><div className="text-sm font-semibold text-ink">Keep answers trustworthy</div><p className="mt-1 text-xs leading-5 text-slate-600">Upload current, official college PDFs and organize them by topic. The assistant cites pages and abstains when it cannot find support in the documents.</p></div>
    </div>
  </div>;
}
