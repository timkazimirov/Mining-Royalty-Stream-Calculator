import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calculator } from "lucide-react";
import type { RoyaltyInputs } from "@/lib/calculations";
import { formatCurrency, formatNumber } from "@/lib/calculations";

interface CalculationDrawerProps {
  inputs: RoyaltyInputs;
}

function Step({
  num,
  title,
  children,
}: {
  num: number;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <div className="w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center flex-shrink-0">
          {num}
        </div>
        <h3 className="text-sm font-semibold">{title}</h3>
      </div>
      <div className="ml-8 text-sm text-muted-foreground space-y-1">{children}</div>
    </div>
  );
}

function Formula({ text }: { text: string }) {
  return (
    <div className="bg-muted rounded-md px-3 py-2 font-mono text-xs text-foreground my-2 break-all">
      {text}
    </div>
  );
}

export function CalculationDrawer({ inputs }: CalculationDrawerProps) {
  const royaltyTypeDescriptions: Record<string, string> = {
    NSR: "Net Smelter Return — royalty on revenue net of treatment and refining charges",
    GRR: "Gross Revenue Royalty — royalty on total revenue before any deductions",
    NPI: "Net Profits Interest — royalty on net profit after operating costs and sustaining capex",
    PerUnit: "Per-unit royalty — fixed dollar amount per unit of production",
  };

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" size="sm" data-testid="button-calc-steps">
          <Calculator className="w-3.5 h-3.5 mr-1.5" />
          Calculation Steps
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-full max-w-lg overflow-y-auto">
        <SheetHeader className="mb-6">
          <SheetTitle className="flex items-center gap-2">
            <Calculator className="w-4 h-4" />
            Calculation Methodology
          </SheetTitle>
          <p className="text-sm text-muted-foreground">
            Plain-English explanation of how each value is computed
          </p>
        </SheetHeader>

        <div className="space-y-6">
          <div className="rounded-md bg-muted/50 border border-border p-3">
            <div className="flex items-center gap-2 mb-1">
              <Badge variant="secondary">{inputs.royaltyType}</Badge>
              <span className="text-xs font-medium">Selected Royalty Type</span>
            </div>
            <p className="text-xs text-muted-foreground">
              {royaltyTypeDescriptions[inputs.royaltyType]}
            </p>
          </div>

          <Step num={1} title="Production Schedule">
            <p>
              Annual production starts at the constant rate of{" "}
              <strong>{formatNumber(inputs.constantProduction, 0)} units/year</strong>.
            </p>
            {inputs.rampUp !== "none" && (
              <p>
                A <strong>{inputs.rampUp === "linear" ? "linear" : "S-curve"}</strong> ramp-up is
                applied over the first <strong>{inputs.rampUpYears} years</strong>. In each ramp year,
                actual production = Steady State × Ramp Factor.
              </p>
            )}
            <Formula
              text={
                inputs.rampUp === "linear"
                  ? "Ramp Factor = Year / RampUpYears"
                  : inputs.rampUp === "scurve"
                  ? "Ramp Factor = Sigmoid(t) normalized to [0, 1] where t = Year / RampUpYears"
                  : "No ramp-up applied. Production = constant."
              }
            />
          </Step>

          <Step num={2} title="Revenue Calculation">
            <p>
              Revenue is based on payable production (after applying payable factor{" "}
              <strong>{(inputs.payableFactor * 100).toFixed(1)}%</strong>) multiplied by the
              commodity price.
            </p>
            <Formula text="Revenue = Production × PayableFactor × Price" />
            <p>
              At steady state: {formatNumber(inputs.constantProduction, 0)} × {inputs.payableFactor} ×{" "}
              {formatCurrency(inputs.flatPrice)} ={" "}
              {formatCurrency(inputs.constantProduction * inputs.payableFactor * inputs.flatPrice, true)}/yr
            </p>
          </Step>

          <Step num={3} title="Royalty Base">
            {inputs.royaltyType === "NSR" && (
              <>
                <p>For NSR, the royalty base is revenue net of treatment and refining charges (TC/RC).</p>
                <Formula
                  text={`NSR Base = PayableProduction × (Price − TC/RC)\n       = PayableProduction × (${formatCurrency(inputs.flatPrice)} − ${formatCurrency(inputs.tcrc)})`}
                />
              </>
            )}
            {inputs.royaltyType === "GRR" && (
              <>
                <p>For GRR, the royalty base equals total gross revenue with no deductions.</p>
                <Formula text="GRR Base = Revenue (no deductions)" />
              </>
            )}
            {inputs.royaltyType === "NPI" && (
              <>
                <p>
                  For NPI, the royalty base is net profit after operating costs (
                  {formatCurrency(inputs.opex)}/unit) and sustaining capex (
                  {formatCurrency(inputs.sustainingCapex, true)}/yr).
                </p>
                <Formula text="Net Profit = Revenue − (Opex × Production) − SustainingCapex" />
                <p>Negative net profit years pay zero royalty.</p>
              </>
            )}
            {inputs.royaltyType === "PerUnit" && (
              <>
                <p>For per-unit royalties, the base is simply units produced.</p>
                <Formula text="Royalty = Production × Rate ($/unit)" />
              </>
            )}
          </Step>

          <Step num={4} title="Royalty Payment">
            {inputs.royaltyType !== "PerUnit" ? (
              <>
                <p>
                  The royalty rate of <strong>{inputs.royaltyRate}%</strong> is applied to the royalty
                  base.
                </p>
                <Formula text="Royalty Payment = Royalty Base × Rate%" />
              </>
            ) : (
              <Formula text={`Royalty Payment = Production × $${inputs.royaltyRate}/unit`} />
            )}

            {inputs.stepUpEnabled && (
              <p>
                A step-up to <strong>{inputs.stepUpRate}%</strong> applies from{" "}
                <strong>Year {inputs.stepUpYear}</strong> onwards.
              </p>
            )}
            {inputs.buybackEnabled && (
              <p>
                After <strong>Year {inputs.buybackYear}</strong>, the operator has bought back{" "}
                <strong>{(inputs.buybackFraction * 100).toFixed(0)}%</strong> of the royalty, so
                payments are reduced by that fraction.
              </p>
            )}
            {inputs.floorEnabled && (
              <p>
                A minimum floor of <strong>{formatCurrency(inputs.floorAmount, true)}/yr</strong> applies
                — payments are at least this amount each year.
              </p>
            )}
            {inputs.capEnabled && (
              <p>
                Once cumulative royalties reach the cap of{" "}
                <strong>{formatCurrency(inputs.capAmount, true)}</strong>, all future payments stop.
              </p>
            )}
          </Step>

          <Step num={5} title="Discounting (NPV)">
            <p>
              Each year's royalty payment is discounted at <strong>{inputs.discountRate}%</strong> per
              annum. Payments start in Year 1 (calendar year {inputs.startYear}).
            </p>
            <Formula text={`PV(Year t) = Royalty(t) / (1 + ${inputs.discountRate / 100})^t\nNPV = Σ PV(Year t) for t = 1 to Mine Life`} />
          </Step>

          {inputs.purchasePrice > 0 && (
            <Step num={6} title="IRR & Payback">
              <p>
                With a purchase price of{" "}
                <strong>{formatCurrency(inputs.purchasePrice, true)}</strong>, the IRR is computed as
                the discount rate that sets NPV to zero on the cash flow stream starting with the
                negative outflow at Year 0.
              </p>
              <Formula
                text={`Cash Flows: [−${formatCurrency(inputs.purchasePrice, true)}, R1, R2, ..., Rn]\nIRR = rate where NPV(cash flows) = 0`}
              />
              <p>
                Payback year is the first year in which cumulative royalties equal or exceed the
                purchase price.
              </p>
            </Step>
          )}

          <div className="border-t border-border pt-4">
            <p className="text-xs text-muted-foreground leading-relaxed">
              <strong>Model Assumptions:</strong> This model assumes all royalty payments are received
              at year-end. Production is pre-tax. No inflation adjustment is applied unless the price
              deck explicitly includes it. The NPI royalty assumes no loss carry-forward (negative
              years are ignored). IRR is solved numerically using Newton-Raphson iteration.
            </p>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
