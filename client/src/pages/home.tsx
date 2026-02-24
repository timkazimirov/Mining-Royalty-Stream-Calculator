import { useState, useMemo, useCallback } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Download, TrendingUp, RefreshCw } from "lucide-react";
import { InputsPanel } from "@/components/InputsPanel";
import { KpiCards } from "@/components/KpiCards";
import { RoyaltyCharts } from "@/components/RoyaltyCharts";
import { CashFlowTable } from "@/components/CashFlowTable";
import { CalculationDrawer } from "@/components/CalculationDrawer";
import {
  computeYearlyData,
  computeSummary,
  DEFAULT_INPUTS,
  type RoyaltyInputs,
} from "@/lib/calculations";

export default function Home() {
  const [inputs, setInputs] = useState<RoyaltyInputs>(DEFAULT_INPUTS);

  const data = useMemo(() => computeYearlyData(inputs), [inputs]);
  const summary = useMemo(() => computeSummary(data, inputs), [data, inputs]);

  const handleSensitivityClick = useCallback(
    (price: number, dr: number) => {
      setInputs((prev) => ({
        ...prev,
        flatPrice: Math.round(price * 100) / 100,
        priceSchedule: Array(prev.mineLife).fill(Math.round(price * 100) / 100),
        discountRate: dr,
      }));
    },
    []
  );

  const handleReset = () => setInputs(DEFAULT_INPUTS);

  const royaltyTypeLabel: Record<string, string> = {
    NSR: "Net Smelter Return",
    GRR: "Gross Revenue Royalty",
    NPI: "Net Profits Interest",
    PerUnit: "Per Unit Royalty",
  };

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Left Panel — Inputs */}
      <div className="w-80 flex-shrink-0 border-r border-border flex flex-col bg-sidebar">
        <div className="flex-shrink-0 flex items-center justify-between px-4 py-3 border-b border-sidebar-border">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-md bg-primary flex items-center justify-center">
              <TrendingUp className="w-4 h-4 text-primary-foreground" />
            </div>
            <div>
              <span className="text-sm font-bold tracking-tight">RoyaltyStream</span>
            </div>
          </div>
          <Button
            size="icon"
            variant="ghost"
            onClick={handleReset}
            title="Reset to defaults"
            data-testid="button-reset"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </Button>
        </div>

        <ScrollArea className="flex-1">
          <InputsPanel inputs={inputs} onChange={setInputs} />
        </ScrollArea>
      </div>

      {/* Right Panel — Outputs */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Header */}
        <div className="flex-shrink-0 flex items-center justify-between px-6 py-3 border-b border-border bg-background gap-4">
          <div className="flex items-center gap-3 flex-wrap">
            <div>
              <h1 className="text-base font-semibold leading-tight">Royalty Cash Flow Analysis</h1>
              <p className="text-xs text-muted-foreground">
                {inputs.mineLife}-year mine life · {inputs.royaltyRate}% {inputs.royaltyType} ·{" "}
                {royaltyTypeLabel[inputs.royaltyType]}
              </p>
            </div>
            <Badge variant="outline" className="text-xs">
              {inputs.mode === "simple" ? "Simple Mode" : "Advanced Mode"}
            </Badge>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <CalculationDrawer inputs={inputs} />
          </div>
        </div>

        {/* Content */}
        <ScrollArea className="flex-1">
          <div className="px-6 py-5 space-y-5">
            {/* KPI Cards */}
            <KpiCards
              summary={summary}
              inputs={{ purchasePrice: inputs.purchasePrice, discountRate: inputs.discountRate }}
            />

            {/* Charts */}
            <RoyaltyCharts
              data={data}
              inputs={inputs}
              onSensitivityCellClick={handleSensitivityClick}
            />

            {/* Cash Flow Table */}
            <CashFlowTable data={data} inputs={inputs} />

            {/* Assumptions Footer */}
            <div className="rounded-md border border-border bg-muted/30 px-4 py-3">
              <p className="text-xs font-semibold text-foreground mb-1.5">Model Assumptions & Limitations</p>
              <div className="text-xs text-muted-foreground space-y-1 leading-relaxed">
                <p>
                  <strong>Included:</strong> Annual royalty payments, payable factor, TC/RC deductions
                  (NSR), operating costs and sustaining capex (NPI), production ramp-up, step-up rates,
                  payment caps/floors, buyback options, NPV discounting, IRR, scenario analysis (Bear/Base/Bull),
                  and sensitivity to price and discount rate.
                </p>
                <p>
                  <strong>Excluded:</strong> Income tax effects on royalty payments, inflation/escalation
                  on costs or prices (unless encoded in user-provided price deck), streaming economics
                  (fixed purchase price on metal delivery), royalty transfer fees or legal costs, exchange
                  rates beyond a flat FX assumption, and hedging.
                </p>
                <p>
                  <strong>Methodology:</strong> All payments assumed year-end. NPV computed using
                  end-of-period discounting. IRR solved numerically. Bear scenario applies −25% to price
                  and −15% to production; Bull applies +25% to price and +10% to production.
                </p>
              </div>
            </div>
          </div>
        </ScrollArea>
      </div>
    </div>
  );
}
