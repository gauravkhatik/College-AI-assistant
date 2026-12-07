import { BookOpen, ChevronDown, Clock3, Menu, MessageCircle, Plus, Send, Sparkles, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { MouseEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Brand } from "../components/Brand";
import { MessageBubble } from "../components/MessageBubble";
import { useAuth } from "../context/AuthContext";
import { api, errorMessage } from "../services/api";
import type { Conversation, Message } from "../types";

const suggested = [
  "What documents are required for admission?",
  "What is the attendance requirement?",
  "What scholarships are available?",
  "What are the hostel rules?",
  "Which companies visit the college?",
  "What is the college working time?"
];

export function ChatPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  async function loadConversations() {
    try {
      const { data } = await api.get<Conversation[]>("/chat/conversations");
      setConversations(data);
    } catch (e) { setError(errorMessage(e)); }
    finally { setHistoryLoading(false); }
  }

  useEffect(() => { void loadConversations(); }, []);
  useEffect(() => { scrollRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, loading]);

  async function openConversation(id: number) {
    setError("");
    try {
      const { data } = await api.get<Conversation & { messages: Message[] }>(`/chat/conversations/${id}`);
      setActiveId(id);
      setMessages(data.messages);
      setSidebarOpen(false);
    } catch (e) { setError(errorMessage(e)); }
  }

  function newChat() {
    setActiveId(null);
    setMessages([]);
    setError("");
    setSidebarOpen(false);
  }

  async function sendQuestion(text = question) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    setQuestion("");
    setError("");
    const localQuestion: Message = { id: Date.now(), conversation_id: activeId ?? 0, role: "user", content: trimmed, sources: [], created_at: new Date().toISOString() };
    setMessages((current) => [...current, localQuestion]);
    setLoading(true);
    try {
      const { data } = await api.post<Message>("/chat/ask", { question: trimmed, conversation_id: activeId });
      setActiveId(data.conversation_id);
      setMessages((current) => [...current, data]);
      await loadConversations();
    } catch (e) {
      setError(errorMessage(e));
      setMessages((current) => current.filter((message) => message.id !== localQuestion.id));
      setQuestion(trimmed);
    } finally { setLoading(false); }
  }

  async function deleteConversation(event: MouseEvent, id: number) {
    event.stopPropagation();
    try {
      await api.delete(`/chat/conversations/${id}`);
      setConversations((items) => items.filter((item) => item.id !== id));
      if (activeId === id) newChat();
    } catch (e) { setError(errorMessage(e)); }
  }

  return <div className="flex h-screen overflow-hidden bg-white">
    {sidebarOpen && <button aria-label="Close history" onClick={() => setSidebarOpen(false)} className="fixed inset-0 z-30 bg-slate-950/30 md:hidden" />}
    <aside className={`fixed inset-y-0 left-0 z-40 flex w-[280px] flex-col border-r border-line bg-[#fbfcff] transition-transform md:static md:z-auto md:translate-x-0 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}`}>
      <div className="flex h-[76px] items-center justify-between border-b border-line px-5">
        <Brand />
        <button onClick={() => setSidebarOpen(false)} className="rounded-lg p-2 text-muted md:hidden" aria-label="Close sidebar"><X size={18} /></button>
      </div>
      <div className="p-4">
        <button onClick={newChat} className="flex w-full items-center justify-center gap-2 rounded-xl border border-line bg-white px-3 py-2.5 text-sm font-semibold text-ink shadow-sm hover:border-brand/40 hover:text-brand"><Plus size={17} />Start a new chat</button>
      </div>
      <div className="px-5 pb-2 text-[10px] font-bold uppercase tracking-[.14em] text-slate-400">Recent conversations</div>
      <div className="flex-1 space-y-1 overflow-y-auto px-3 pb-3">
        {historyLoading ? <div className="px-3 py-3 text-xs text-muted">Loading history…</div> : conversations.map((item) => (
          <div key={item.id} className={`group flex items-center rounded-xl ${activeId === item.id ? "bg-indigo-50" : "hover:bg-slate-100"}`}>
            <button onClick={() => void openConversation(item.id)} className={`flex min-w-0 flex-1 items-center gap-2.5 px-3 py-2.5 text-left text-xs ${activeId === item.id ? "font-semibold text-brand" : "text-slate-600"}`}>
              <MessageCircle size={15} className="shrink-0" /><span className="truncate">{item.title}</span>
            </button>
            <button onClick={(event) => void deleteConversation(event, item.id)} className="mr-2 hidden rounded-md p-1.5 text-slate-400 hover:bg-white hover:text-red-500 group-hover:block" title="Delete conversation"><X size={13} /></button>
          </div>
        ))}
        {!historyLoading && conversations.length === 0 && <div className="px-3 py-4 text-xs leading-5 text-muted">Your conversations will appear here.</div>}
      </div>
      <div className="border-t border-line p-4">
        <div className="flex items-center gap-3 rounded-xl p-2">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-indigo-100 text-sm font-bold text-brand">{user?.full_name.slice(0, 1).toUpperCase()}</div>
          <div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold text-ink">{user?.full_name}</div><div className="truncate text-xs text-muted">Student account</div></div>
          <button onClick={() => { signOut(); navigate("/login"); }} className="text-xs text-muted hover:text-ink">Sign out</button>
        </div>
      </div>
    </aside>
    <section className="flex min-w-0 flex-1 flex-col">
      <header className="flex h-[70px] shrink-0 items-center justify-between border-b border-line px-4 md:px-8">
        <div className="flex items-center gap-3"><button className="rounded-lg p-2 text-muted hover:bg-slate-50 md:hidden" onClick={() => setSidebarOpen(true)} aria-label="Open history"><Menu size={19} /></button><div><h1 className="text-sm font-bold text-ink">College AI assistant</h1><p className="mt-0.5 hidden text-xs text-muted sm:block">Ask questions about your college</p></div></div>
        <div className="hidden items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 sm:flex"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />Answers grounded in college documents</div>
      </header>
      <div className="flex-1 overflow-y-auto">
        <div className={`mx-auto flex min-h-full w-full max-w-4xl flex-col px-4 md:px-8 ${messages.length ? "py-7" : "justify-center py-10"}`}>
          {messages.length === 0 ? <div className="mx-auto w-full max-w-2xl">
            <div className="mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-indigo-50 text-brand"><Sparkles size={25} /></div>
            <h2 className="text-3xl font-bold tracking-tight text-ink md:text-[38px]">Hi{user?.full_name ? `, ${user.full_name.split(" ")[0]}` : ""}. What can I help you find?</h2>
            <p className="mt-3 max-w-lg text-sm leading-6 text-muted">Get clear answers about admissions, academics, fees, campus life and more — with references to official college documents.</p>
            <div className="mt-9 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-400"><BookOpen size={14} />Try asking</div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {suggested.map((prompt) => <button key={prompt} onClick={() => void sendQuestion(prompt)} className="group flex items-center justify-between rounded-xl border border-line bg-white px-4 py-3 text-left text-sm text-slate-600 shadow-sm transition hover:border-brand/40 hover:text-brand"><span>{prompt}</span><ChevronDown size={15} className="-rotate-90 text-slate-300 group-hover:text-brand" /></button>)}
            </div>
          </div> : <div className="space-y-7">
            {messages.map((message) => <MessageBubble key={message.id} message={message} />)}
            {loading && <div className="flex gap-3"><div className="grid h-8 w-8 place-items-center rounded-full bg-brand text-white"><Sparkles size={16} /></div><div className="flex items-center gap-2 rounded-2xl border border-line bg-white px-4 py-3 text-sm text-muted"><span className="typing-dot" /><span className="typing-dot delay-1" /><span className="typing-dot delay-2" /><span className="ml-1">Checking college documents…</span></div></div>}
          </div>}
          <div ref={scrollRef} />
        </div>
      </div>
      <div className="shrink-0 bg-gradient-to-t from-white via-white to-transparent px-4 pb-4 pt-3 md:px-8 md:pb-6">
        <div className="mx-auto max-w-4xl">
          {error && <div role="alert" className="mb-2 rounded-xl border border-red-100 bg-red-50 px-4 py-2.5 text-sm text-red-700">{error}</div>}
          <form onSubmit={(event: FormEvent) => { event.preventDefault(); void sendQuestion(); }} className="flex items-end gap-3 rounded-2xl border border-slate-200 bg-white p-2.5 shadow-card focus-within:border-brand/40">
            <textarea value={question} onChange={(event) => setQuestion(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void sendQuestion(); } }} rows={1} maxLength={2000} placeholder="Ask a question about your college…" className="max-h-36 min-h-[42px] flex-1 resize-y bg-transparent px-2 py-2 text-sm leading-5 text-ink outline-none placeholder:text-slate-400" />
            <button disabled={!question.trim() || loading} className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand text-white transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:bg-slate-200" aria-label="Send question"><Send size={17} /></button>
          </form>
          <div className="mt-2 flex items-center justify-center gap-1.5 text-[11px] text-slate-400"><Clock3 size={12} />For important decisions, confirm details with college administration.</div>
        </div>
      </div>
    </section>
  </div>;
}
