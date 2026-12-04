import { Link2, ShieldCheck } from "lucide-react";
import type { EvidenceLevel } from "@/lib/talent";

export function EvidenceBadge({ level }: { level: EvidenceLevel }) {
  return (
    <span className={`evidence-badge ${level.toLowerCase()}`}>
      {level === "Linked" ? <Link2 size={11} /> : <ShieldCheck size={11} />}
      {level}
    </span>
  );
}
