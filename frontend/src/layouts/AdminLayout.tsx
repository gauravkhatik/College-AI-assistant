import { LayoutDashboard, LogOut, MessageSquareText, PanelLeftClose, PanelLeftOpen, Settings2 } from "lucide-react";
import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { Brand } from "../components/Brand";
import { useAuth } from "../context/AuthContext";

export function AdminLayout() {
  const [expanded, setExpanded] = useState(true);
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  function logout() { signOut(); navigate("/login"); }
  const nav = [
    { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true },
    { to: "/admin/documents", label: "Documents", icon: MessageSquareText },
    { to: "/admin/categories", label: "Categories", icon: Settings2 }
  ];

  return <div className="min-h-screen bg-canvas">
    <aside className={`fixed inset-y-0 left-0 z-20 hidden border-r border-line bg-white transition-all md:flex md:flex-col ${expanded ? "w-64" : "w-[76px]"}`}>
      <div className="flex h-[76px] items-center justify-between border-b border-line px-5">
        {expanded && <Brand />}
        <button onClick={() => setExpanded(!expanded)} className="rounded-lg p-2 text-muted hover:bg-slate-50" aria-label="Toggle sidebar">
          {expanded ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}
        </button>
      </div>
      <div className="px-3 pt-7">
        {expanded && <div className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[.14em] text-slate-400">Workspace</div>}
        <nav className="space-y-1">
          {nav.map(({ to, label, icon: Icon, end }) => <NavLink key={to} to={to} end={end} title={expanded ? undefined : label}
            className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${isActive ? "bg-indigo-50 text-brand" : "text-slate-600 hover:bg-slate-50"}`}>
            <Icon size={18} />{expanded && label}
          </NavLink>)}
        </nav>
      </div>
      <div className="mt-auto border-t border-line p-4">
        {expanded && <div className="mb-4 truncate text-sm font-semibold text-ink">{user?.full_name}<div className="mt-1 text-xs font-normal text-muted">Administrator</div></div>}
        <button onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"><LogOut size={17} />{expanded && "Sign out"}</button>
      </div>
    </aside>
    <div className={`min-h-screen transition-all ${expanded ? "md:pl-64" : "md:pl-[76px]"}`}>
      <header className="sticky top-0 z-10 flex h-[76px] items-center justify-between border-b border-line bg-white/90 px-5 backdrop-blur md:px-9">
        <div className="md:hidden"><Brand /></div>
        <div className="hidden text-sm font-medium text-muted md:block">Administration / <span className="text-ink">Dashboard</span></div>
        <div className="flex items-center gap-2 text-sm font-medium text-ink"><span className="h-2 w-2 rounded-full bg-emerald-500" />System active</div>
      </header>
      <nav className="flex gap-2 overflow-x-auto border-b border-line bg-white px-4 py-2 md:hidden">
        {nav.map(({ to, label, icon: Icon, end }) => <NavLink key={to} to={to} end={end} className={({ isActive }) => `inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium ${isActive ? "bg-indigo-50 text-brand" : "text-slate-600"}`}><Icon size={15} />{label}</NavLink>)}
        <button onClick={logout} className="ml-auto shrink-0 px-3 text-xs text-muted">Sign out</button>
      </nav>
      <main className="mx-auto max-w-[1440px] p-5 md:p-9"><Outlet /></main>
    </div>
  </div>;
}
