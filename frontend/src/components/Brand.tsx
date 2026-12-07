import { GraduationCap } from "lucide-react";

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <div className="grid h-10 w-10 place-items-center rounded-xl bg-brand text-white shadow-sm">
        <GraduationCap size={22} />
      </div>
      {!compact && <div>
        <div className="font-bold leading-tight text-ink">Campus Companion</div>
        <div className="mt-1 text-[11px] font-medium uppercase tracking-[.12em] text-muted">College AI assistant</div>
      </div>}
    </div>
  );
}
