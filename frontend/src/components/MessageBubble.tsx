import { useState } from "react";
import { Check, Copy, GraduationCap, UserRound } from "lucide-react";
import ReactMarkdown from "react-markdown";
import type { Message } from "../types";

export function MessageBubble({ message }: { message: Message }) {
  const [copied, setCopied] = useState(false);
  const assistant = message.role === "assistant";

  async function copyAnswer() {
    await navigator.clipboard.writeText(message.content);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className={`flex gap-3 ${assistant ? "" : "flex-row-reverse"}`}>
      <div className={`mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-full ${assistant ? "bg-brand text-white" : "bg-slate-200 text-slate-600"}`}>
        {assistant ? <GraduationCap size={17} /> : <UserRound size={16} />}
      </div>
      <div className={`min-w-0 max-w-[780px] ${assistant ? "flex-1" : "max-w-[78%]"}`}>
        <div className={`rounded-2xl px-4 py-3.5 ${assistant ? "border border-line bg-white shadow-sm" : "bg-brand text-white"}`}>
          {assistant ? <div className="markdown-answer"><ReactMarkdown>{message.content}</ReactMarkdown></div> : <p className="whitespace-pre-wrap text-sm leading-6">{message.content}</p>}
        </div>
        {assistant && message.sources.length > 0 && <div className="mt-2 space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-muted">Sources</div>
          <div className="flex flex-wrap gap-2">
            {message.sources.map((source, index) => (
              <details key={`${source.document_id}-${source.page_number}-${index}`} className="group relative">
                <summary className="cursor-pointer list-none rounded-lg border border-line bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:border-brand/40 hover:text-brand">
                  {source.filename} · p. {source.page_number}
                </summary>
                <div className="absolute left-0 top-full z-10 mt-2 w-72 rounded-xl border border-line bg-white p-3 text-xs leading-5 text-muted shadow-card">
                  <div className="mb-1 font-semibold text-ink">{source.category}</div>{source.excerpt}
                </div>
              </details>
            ))}
          </div>
        </div>}
        {assistant && <button onClick={copyAnswer} className="mt-2 inline-flex items-center gap-1.5 text-xs text-muted hover:text-ink" aria-label="Copy answer">
          {copied ? <Check size={13} /> : <Copy size={13} />}{copied ? "Copied" : "Copy"}
        </button>}
      </div>
    </div>
  );
}
