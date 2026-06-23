import { FileText, CheckCircle2, AlertTriangle, Percent, Clock } from "lucide-react";
import { DashboardStats } from "../types";

interface StatsGridProps {
  stats: DashboardStats;
}

export default function StatsGrid({ stats }: StatsGridProps) {
  const items = [
    {
      id: "total",
      label: "Arquivos Enviados",
      value: stats.totalCount,
      icon: FileText,
      color: "text-blue-600 dark:text-blue-400",
      bg: "bg-blue-50 dark:bg-blue-950/40 border-blue-100 dark:border-blue-900/30",
    },
    {
      id: "success",
      label: "Processados com Sucesso",
      value: stats.successCount,
      icon: CheckCircle2,
      color: "text-emerald-600 dark:text-emerald-400",
      bg: "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-100 dark:border-emerald-900/30",
    },
    {
      id: "error",
      label: "Processados com Erro",
      value: stats.errorCount,
      icon: AlertTriangle,
      color: "text-amber-600 dark:text-amber-400",
      bg: "bg-amber-50 dark:bg-amber-950/40 border-amber-100 dark:border-amber-900/30",
    },
    {
      id: "percent",
      label: "Taxa de Sucesso",
      value: `${stats.successPercent}%`,
      icon: Percent,
      color: "text-indigo-600 dark:text-indigo-400",
      bg: "bg-indigo-50 dark:bg-indigo-950/40 border-indigo-100 dark:border-indigo-900/30",
    },
    {
      id: "time",
      label: "Tempo Médio",
      value: stats.averageTime > 0 ? `${(stats.averageTime / 1000).toFixed(2)}s` : "0.00s",
      icon: Clock,
      color: "text-purple-600 dark:text-purple-400",
      bg: "bg-purple-50 dark:bg-purple-950/40 border-purple-100 dark:border-purple-900/30",
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <div
            key={item.id}
            id={`stat-card-${item.id}`}
            className={`p-4 rounded-xl border ${item.bg} flex flex-col justify-between shadow-xs transition-all hover:scale-[1.01]`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                {item.label}
              </span>
              <Icon className={`w-4 h-4 ${item.color} shrink-0`} />
            </div>
            <div className="mt-2">
              <span className="text-xl md:text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
                {item.value}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
