import {
  AlertTriangle,
  CheckCircle2,
  GitMerge,
  XCircle,
} from "lucide-react";
import type { CompanyStatus } from "../types/company";

interface StatusStyleConfig {
  bg: string;
  text: string;
  border: string;
  Icon: typeof CheckCircle2;
}

const STATUS_STYLE_MAP: Record<CompanyStatus, StatusStyleConfig> = {
  Active: {
    bg: "bg-[#ECFDF5]",
    text: "text-[#065F46]",
    border: "border-[#A7F3D0]",
    Icon: CheckCircle2,
  },
  Amalgamated: {
    bg: "bg-[#EEF2FF]",
    text: "text-[#3730A3]",
    border: "border-[#C7D2FE]",
    Icon: GitMerge,
  },
  "Under Liquidation": {
    bg: "bg-[#FFFBEB]",
    text: "text-[#92400E]",
    border: "border-[#FDE68A]",
    Icon: AlertTriangle,
  },
  "Strike Off": {
    bg: "bg-[#FFF1F2]",
    text: "text-[#9F1239]",
    border: "border-[#FECDD3]",
    Icon: XCircle,
  },
};

interface StatusBadgeProps {
  status: CompanyStatus;
  compact?: boolean;
}

export function StatusBadge({ status, compact = false }: StatusBadgeProps) {
  const { bg, text, border, Icon } = STATUS_STYLE_MAP[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium whitespace-nowrap ${bg} ${text} ${border} ${
        compact ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-0.5 text-xs"
      }`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}
