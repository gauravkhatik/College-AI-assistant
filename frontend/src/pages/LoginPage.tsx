import { ArrowRight, BookOpenCheck, CheckCircle2, GraduationCap, ShieldCheck, Sparkles } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Brand } from "../components/Brand";
import { useAuth } from "../context/AuthContext";
import { api, errorMessage } from "../services/api";
import type { AuthResponse } from "../types";

export function LoginPage() {
  const [registering, setRegistering] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { token, user, signIn } = useAuth();
  const navigate = useNavigate();

  if (token && user) return <Navigate to={user.role === "admin" ? "/admin" : "/chat"} replace />;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { data } = await api.post<AuthResponse>(registering ? "/auth/register" : "/auth/login",
        registering ? { email, password, full_name: fullName } : { email, password });
      signIn(data);
      navigate(data.user.role === "admin" ? "/admin" : "/chat");
    } catch (e) { setError(errorMessage(e)); }
    finally { setBusy(false); }
  }

  return <div className="min-h-screen bg-white lg:grid lg:grid-cols-[1.05fr_.95fr]">
    <section className="relative hidden overflow-hidden bg-[#18213b] p-12 text-white lg:flex lg:flex-col lg:justify-between xl:p-16">
      <div className="absolute -right-32 -top-32 h-[440px] w-[440px] rounded-full border border-white/10" />
      <div className="absolute -right-12 -top-12 h-[280px] w-[280px] rounded-full border border-white/10" />
      <div className="relative"><Brand /></div>
      <div className="relative max-w-xl">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-indigo-100"><Sparkles size={14} /> Your campus, made clearer</div>
        <h1 className="text-5xl font-semibold leading-[1.12] tracking-tight xl:text-6xl">Good answers.<br /><span className="text-indigo-300">Grounded in your college.</span></h1>
        <p className="mt-6 max-w-md text-base leading-7 text-slate-300">Find clear, reliable information about courses, admissions, campus services and more — all in one place.</p>
        <div className="mt-10 space-y-4 text-sm text-slate-200">
          <div className="flex items-center gap-3"><CheckCircle2 size={17} className="text-emerald-300" /> Answers sourced from official college documents</div>
          <div className="flex items-center gap-3"><BookOpenCheck size={17} className="text-emerald-300" /> See the document and page behind every answer</div>
          <div className="flex items-center gap-3"><ShieldCheck size={17} className="text-emerald-300" /> Designed to say when information isn't available</div>
        </div>
      </div>
      <div className="relative text-xs text-slate-400">A helpful guide for every step of your college journey.</div>
    </section>
    <section className="flex min-h-screen items-center justify-center bg-canvas px-5 py-12">
      <div className="w-full max-w-[410px]">
        <div className="mb-10 lg:hidden"><Brand /></div>
        <div className="mb-8">
          <div className="mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-indigo-50 text-brand"><GraduationCap size={24} /></div>
          <h2 className="text-2xl font-bold tracking-tight text-ink">{registering ? "Create your student account" : "Welcome back"}</h2>
          <p className="mt-2 text-sm text-muted">{registering ? "Register to get started with your campus assistant." : "Sign in to continue to your campus assistant."}</p>
        </div>
        <form onSubmit={submit} className="space-y-4">
          {registering && <label className="block text-sm font-medium text-slate-700">Full name<input required minLength={2} maxLength={160} value={fullName} onChange={(e) => setFullName(e.target.value)} className="field mt-2" placeholder="Your name" /></label>}
          <label className="block text-sm font-medium text-slate-700">Email address<input required type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="field mt-2" placeholder="you@college.edu" /></label>
          <label className="block text-sm font-medium text-slate-700">Password<input required type="password" minLength={registering ? 8 : undefined} autoComplete={registering ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} className="field mt-2" placeholder="Enter your password" /></label>
          {error && <div role="alert" className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
          <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-60">
            {busy ? "Please wait…" : registering ? "Create account" : "Sign in"}{!busy && <ArrowRight size={16} />}
          </button>
        </form>
        <div className="mt-7 text-center text-sm text-muted">
          {registering ? "Already have an account?" : "New to Campus Companion?"}{" "}
          <button onClick={() => { setRegistering(!registering); setError(""); }} className="font-semibold text-brand hover:text-brand-dark">{registering ? "Sign in" : "Create an account"}</button>
        </div>
        <p className="mt-12 text-center text-xs leading-5 text-slate-400">Student accounts are open for registration. Administrator access is provisioned by your college.</p>
      </div>
    </section>
  </div>;
}
