import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import type { YearlyData, RoyaltyInputs } from "@/lib/calculations";
import { formatCurrency, formatNumber } from "@/lib/calculations";

interface CashFlowTableProps {
  data: YearlyData[];
  inputs: RoyaltyInputs;
}

export function CashFlowTable({ data, inputs }: CashFlowTableProps) {
  const handleExportCSV = () => {
    const headers = [
      "Year",
      "Calendar Year",
      "Production",
      "Price ($/unit)",
      "Revenue ($)",
      "Royalty Base ($)",
      "Royalty Payment ($)",
      "Discounted Payment ($)",
      "Cumulative ($)",
    ];

    const rows = data.map((d) => [
      d.year,
      inputs.startYear + d.year - 1,
      formatNumber(d.production, 0).replace(/,/g, ""),
      d.price.toFixed(2),
      d.revenue.toFixed(0),
      d.royaltyBase.toFixed(0),
      d.royaltyPayment.toFixed(0),
      d.discountedPayment.toFixed(0),
      d.cumulative.toFixed(0),
    ]);

    const csvContent = [headers, ...rows]
      .map((row) => row.join(","))
      .join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "royalty-cash-flow.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-2">
          <div>
            <CardTitle className="text-sm font-semibold">Cash Flow Schedule</CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">Year-by-year royalty model output</p>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={handleExportCSV}
            data-testid="button-export-csv"
          >
            <Download className="w-3.5 h-3.5 mr-1.5" />
            Export CSV
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto rounded-md border border-border">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-muted/50">
                <th className="px-3 py-2 text-left font-semibold text-muted-foreground whitespace-nowrap">Year</th>
                <th className="px-3 py-2 text-right font-semibold text-muted-foreground whitespace-nowrap">Production</th>
                <th className="px-3 py-2 text-right font-semibold text-muted-foreground whitespace-nowrap">Price</th>
                <th className="px-3 py-2 text-right font-semibold text-muted-foreground whitespace-nowrap">Revenue</th>
                <th className="px-3 py-2 text-right font-semibold text-muted-foreground whitespace-nowrap">Royalty Base</th>
                <th className="px-3 py-2 text-right font-semibold text-muted-foreground whitespace-nowrap">Royalty Pmt</th>
                <th className="px-3 py-2 text-right font-semibold text-muted-foreground whitespace-nowrap">Discounted</th>
                <th className="px-3 py-2 text-right font-semibold text-muted-foreground whitespace-nowrap">Cumulative</th>
              </tr>
            </thead>
            <tbody>
              {data.map((d, i) => (
                <tr
                  key={d.year}
                  className={`border-t border-border/50 ${i % 2 === 0 ? "" : "bg-muted/20"}`}
                  data-testid={`table-row-${d.year}`}
                >
                  <td className="px-3 py-1.5 font-medium text-foreground">
                    <span className="text-muted-foreground mr-1.5">{inputs.startYear + d.year - 1}</span>
                    <Badge variant="outline" className="text-xs py-0">Y{d.year}</Badge>
                  </td>
                  <td className="px-3 py-1.5 text-right tabular-nums">{formatNumber(d.production, 0)}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums">{formatCurrency(d.price)}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums">{formatCurrency(d.revenue, true)}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums text-muted-foreground">{formatCurrency(d.royaltyBase, true)}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums font-semibold text-foreground">{formatCurrency(d.royaltyPayment, true)}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums text-muted-foreground">{formatCurrency(d.discountedPayment, true)}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums">{formatCurrency(d.cumulative, true)}</td>
                </tr>
              ))}
            </tbody>
            {data.length > 0 && (
              <tfoot>
                <tr className="border-t-2 border-border bg-muted/50 font-semibold">
                  <td className="px-3 py-2">Total</td>
                  <td className="px-3 py-2 text-right tabular-nums">—</td>
                  <td className="px-3 py-2 text-right tabular-nums">—</td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {formatCurrency(data.reduce((s, d) => s + d.revenue, 0), true)}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">—</td>
                  <td className="px-3 py-2 text-right tabular-nums text-primary">
                    {formatCurrency(data.reduce((s, d) => s + d.royaltyPayment, 0), true)}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums text-primary">
                    {formatCurrency(data.reduce((s, d) => s + d.discountedPayment, 0), true)}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">—</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
