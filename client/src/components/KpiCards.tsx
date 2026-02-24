import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { TrendingUp, DollarSign, Calendar, BarChart3, Zap, Award } from "lucide-react";
import type { RoyaltySummary } from "@/lib/calculations";
import { formatCurrency, formatNumber } from "@/lib/calculations";

interface KpiCardsProps {
  summary: RoyaltySummary;
  inputs: { purchasePrice: number; discountRate: number };
}

interface KpiCardProps {
  title: string;
  value: string;
  subtitle?: string;
  icon: React.ReactNode;
  badge?: string;
  badgeVariant?: "default" | "secondary" | "destructive" | "outline";
  tooltip?: string;
  muted?: boolean;
}

function KpiCard({ title, value, subtitle, icon, badge, badgeVariant = "secondary", tooltip, muted }: KpiCardProps) {
  const content = (
    <Card className={`transition-all hover-elevate ${muted ? "opacity-50" : ""}`}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-muted-foreground truncate">{title}</p>
            <p className="text-xl font-bold mt-0.5 tabular-nums truncate" data-testid={`kpi-${title.toLowerCase().replace(/\s+/g, "-")}`}>
              {value}
            </p>
            {subtitle && (
              <p className="text-xs text-muted-foreground mt-1 truncate">{subtitle}</p>
            )}
          </div>
          <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
            <div className="w-8 h-8 rounded-md bg-primary/10 flex items-center justify-center text-primary">
              {icon}
            </div>
            {badge && (
              <Badge variant={badgeVariant} className="text-xs">
                {badge}
              </Badge>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );

  if (tooltip) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>{content}</TooltipTrigger>
        <TooltipContent side="bottom" className="text-xs max-w-xs">{tooltip}</TooltipContent>
      </Tooltip>
    );
  }

  return content;
}

export function KpiCards({ summary, inputs }: KpiCardsProps) {
  const hasPurchasePrice = inputs.purchasePrice > 0;

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
      <KpiCard
        title="Total Royalties"
        value={formatCurrency(summary.totalUndiscounted, true)}
        subtitle="Undiscounted"
        icon={<DollarSign className="w-4 h-4" />}
        tooltip="Total royalty payments over the mine life, undiscounted"
      />
      <KpiCard
        title="Royalty NPV"
        value={formatCurrency(summary.npv, true)}
        subtitle={`@ ${inputs.discountRate}% discount`}
        icon={<TrendingUp className="w-4 h-4" />}
        badge={`${inputs.discountRate}% DR`}
        tooltip="Net present value of all future royalty payments discounted at the specified rate"
      />
      <KpiCard
        title="IRR"
        value={hasPurchasePrice && summary.irr !== null ? `${formatNumber(summary.irr, 1)}%` : "—"}
        subtitle={hasPurchasePrice ? "Annual return" : "Set purchase price"}
        icon={<Zap className="w-4 h-4" />}
        muted={!hasPurchasePrice}
        tooltip="Internal rate of return on the royalty investment. Requires purchase price to be set."
      />
      <KpiCard
        title="Payback Year"
        value={
          hasPurchasePrice && summary.paybackYear !== null
            ? `Year ${summary.paybackYear}`
            : "—"
        }
        subtitle={hasPurchasePrice ? "Capital recovered" : "Set purchase price"}
        icon={<Calendar className="w-4 h-4" />}
        muted={!hasPurchasePrice}
        tooltip="Year in which cumulative royalties recover the initial purchase price"
      />
      <KpiCard
        title="Avg Annual"
        value={formatCurrency(summary.averageAnnual, true)}
        subtitle="Per year"
        icon={<BarChart3 className="w-4 h-4" />}
        tooltip="Average annual royalty payment over the mine life"
      />
      <KpiCard
        title="Peak Annual"
        value={formatCurrency(summary.peakAnnual, true)}
        subtitle={`Year ${summary.peakYear}`}
        icon={<Award className="w-4 h-4" />}
        badge={`Yr ${summary.peakYear}`}
        tooltip="Highest single-year royalty payment and the year it occurs"
      />
    </div>
  );
}
