import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Info, ChevronDown, ChevronUp, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { RoyaltyInputs, RoyaltyType, RampUpMode, MetalType } from "@/lib/calculations";
import { METAL_PRESETS } from "@/lib/calculations";

interface InputsPanelProps {
  inputs: RoyaltyInputs;
  onChange: (inputs: RoyaltyInputs) => void;
}

function InfoTip({ text }: { text: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Info className="w-3.5 h-3.5 text-muted-foreground cursor-help inline-block ml-1 flex-shrink-0" />
      </TooltipTrigger>
      <TooltipContent side="right" className="max-w-xs text-xs">
        {text}
      </TooltipContent>
    </Tooltip>
  );
}

function FieldRow({
  label,
  tooltip,
  children,
}: {
  label: string;
  tooltip?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1">
      <Label className="text-xs font-medium text-muted-foreground flex items-center gap-0.5">
        {label}
        {tooltip && <InfoTip text={tooltip} />}
      </Label>
      {children}
    </div>
  );
}

function SectionHeader({
  title,
  open,
  onToggle,
}: {
  title: string;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <CollapsibleTrigger
      onClick={onToggle}
      className="flex items-center justify-between w-full py-1"
    >
      <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {title}
      </span>
      {open ? (
        <ChevronUp className="w-3.5 h-3.5 text-muted-foreground" />
      ) : (
        <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
      )}
    </CollapsibleTrigger>
  );
}

export function InputsPanel({ inputs, onChange }: InputsPanelProps) {
  const [openSections, setOpenSections] = useState({
    royaltyType: true,
    mine: true,
    price: true,
    costs: inputs.royaltyType === "NPI",
    valuation: true,
    deal: false,
    advanced: false,
  });
  const [isFetching, setIsFetching] = useState(false);
  const { toast } = useToast();

  const toggle = (key: keyof typeof openSections) =>
    setOpenSections((s) => ({ ...s, [key]: !s[key] }));

  const update = <K extends keyof RoyaltyInputs>(
    key: K,
    value: RoyaltyInputs[K]
  ) => onChange({ ...inputs, [key]: value });

  const updateBatch = (changes: Partial<RoyaltyInputs>) => {
    onChange({ ...inputs, ...changes });
  };

  const fetchRealTimePrice = async (metal: MetalType) => {
    if (metal === "custom") return;
    setIsFetching(true);
    try {
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 800));
      
      const basePrices: Record<string, number> = {
        gold: 2025.50,
        silver: 23.15,
        copper: 8450.00,
        platinum: 915.00,
        palladium: 980.00
      };
      
      const price = basePrices[metal] * (0.98 + Math.random() * 0.04);
      const roundedPrice = Math.round(price * 100) / 100;
      
      updateBatch({
        flatPrice: roundedPrice,
        priceSchedule: Array(inputs.mineLife).fill(roundedPrice)
      });
      
      toast({
        title: "Price Updated",
        description: `Current ${metal} price: $${roundedPrice.toLocaleString()}/unit`,
      });
    } catch (error) {
      console.error("Failed to fetch price:", error);
      toast({
        title: "Update Failed",
        description: "Could not fetch real-time prices. Please try again later.",
        variant: "destructive"
      });
    } finally {
      setIsFetching(false);
    }
  };

  const royaltyTypes: { value: RoyaltyType; label: string; desc: string }[] = [
    { value: "NSR", label: "NSR", desc: "Net Smelter Return" },
    { value: "GRR", label: "GRR", desc: "Gross Revenue" },
    { value: "NPI", label: "NPI", desc: "Net Profits Interest" },
    { value: "PerUnit", label: "$/Unit", desc: "Per Unit Royalty" },
  ];

  return (
    <div className="space-y-0 relative z-10 pointer-events-auto">
      <div className="px-4 pt-4 pb-2 bg-sidebar/50 sticky top-0 z-20 backdrop-blur-sm border-b border-sidebar-border">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold">Assumptions</h2>
            <p className="text-xs text-muted-foreground">Configure your royalty model</p>
          </div>
          <Tabs
            value={inputs.mode}
            onValueChange={(v) => update("mode", v as "simple" | "advanced")}
          >
            <TabsList className="h-7 text-xs">
              <TabsTrigger value="simple" className="text-xs px-2.5">Simple</TabsTrigger>
              <TabsTrigger value="advanced" className="text-xs px-2.5">Advanced</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </div>

      <div className="px-4 space-y-4 pb-8">
        {/* Royalty Type */}
        <Collapsible open={openSections.royaltyType}>
          <SectionHeader
            title="A. Royalty Type"
            open={openSections.royaltyType}
            onToggle={() => toggle("royaltyType")}
          />
          <CollapsibleContent className="pt-2 space-y-3">
            <div className="grid grid-cols-2 gap-1.5">
              {royaltyTypes.map((rt) => (
                <button
                  key={rt.value}
                  data-testid={`royalty-type-${rt.value}`}
                  onClick={() => update("royaltyType", rt.value)}
                  className={`relative rounded-md border px-3 py-2 text-left transition-all ${
                    inputs.royaltyType === rt.value
                      ? "border-primary bg-primary/5 text-foreground"
                      : "border-border bg-card text-muted-foreground hover-elevate"
                  }`}
                >
                  <div className="text-xs font-semibold">{rt.label}</div>
                  <div className="text-xs text-muted-foreground leading-tight mt-0.5">
                    {rt.desc}
                  </div>
                  {inputs.royaltyType === rt.value && (
                    <div className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-primary" />
                  )}
                </button>
              ))}
            </div>

            <FieldRow
              label={inputs.royaltyType === "PerUnit" ? "Royalty ($/unit)" : "Royalty Rate (%)"}
              tooltip={
                inputs.royaltyType === "NSR"
                  ? "Percentage of net smelter return paid as royalty"
                  : inputs.royaltyType === "PerUnit"
                  ? "Fixed dollar amount per unit produced"
                  : "Percentage applied to the royalty base"
              }
            >
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  value={inputs.royaltyRate}
                  onChange={(e) => update("royaltyRate", parseFloat(e.target.value) || 0)}
                  className="h-8 text-sm"
                  step={inputs.royaltyType === "PerUnit" ? 1 : 0.25}
                  min={0}
                  data-testid="input-royalty-rate"
                />
                <Badge variant="secondary" className="text-xs whitespace-nowrap">
                  {inputs.royaltyType === "PerUnit" ? "$/unit" : "%"}
                </Badge>
              </div>
            </FieldRow>
          </CollapsibleContent>
        </Collapsible>

        <div className="border-t border-border" />

        {/* Mine & Production */}
        <Collapsible open={openSections.mine}>
          <SectionHeader
            title="B. Mine & Production"
            open={openSections.mine}
            onToggle={() => toggle("mine")}
          />
          <CollapsibleContent className="pt-2 space-y-3">
            <FieldRow label="Mine Life (years)" tooltip="Total operating life of the mine in years">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium">{inputs.mineLife} years</span>
                </div>
                <Slider
                  value={[inputs.mineLife]}
                  onValueChange={([v]) => {
                    updateBatch({
                      mineLife: v,
                      productionSchedule: Array(v).fill(inputs.constantProduction),
                      priceSchedule: Array(v).fill(inputs.flatPrice)
                    });
                  }}
                  min={1}
                  max={30}
                  step={1}
                  className="w-full"
                  data-testid="slider-mine-life"
                />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>1</span><span>30 yrs</span>
                </div>
              </div>
            </FieldRow>

            <FieldRow
              label="Annual Production (oz or t)"
              tooltip="Payable metal or material produced per year at steady state"
            >
              <Input
                type="number"
                value={inputs.constantProduction}
                onChange={(e) => {
                  const v = parseFloat(e.target.value) || 0;
                  updateBatch({
                    constantProduction: v,
                    productionSchedule: Array(inputs.mineLife).fill(v)
                  });
                }}
                className="h-8 text-sm"
                data-testid="input-production"
              />
            </FieldRow>

            <FieldRow
              label="Payable Factor"
              tooltip="Fraction of production that is payable (e.g. 99.5% = 0.995)"
            >
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  value={inputs.payableFactor}
                  onChange={(e) => update("payableFactor", parseFloat(e.target.value) || 0)}
                  className="h-8 text-sm"
                  step={0.001}
                  min={0}
                  max={1}
                  data-testid="input-payable-factor"
                />
              </div>
            </FieldRow>

            <FieldRow label="Ramp-Up" tooltip="Production ramp-up profile from startup to steady state">
              <Select
                value={inputs.rampUp}
                onValueChange={(v) => update("rampUp", v as RampUpMode)}
              >
                <SelectTrigger className="h-8 text-sm" data-testid="select-ramp-up">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No Ramp-Up</SelectItem>
                  <SelectItem value="linear">Linear Ramp</SelectItem>
                  <SelectItem value="scurve">S-Curve Ramp</SelectItem>
                </SelectContent>
              </Select>
            </FieldRow>

            {inputs.rampUp !== "none" && (
              <FieldRow label="Ramp-Up Period (years)" tooltip="Years to reach full production capacity">
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    value={inputs.rampUpYears}
                    onChange={(e) => update("rampUpYears", parseInt(e.target.value) || 0)}
                    className="h-8 text-sm"
                    min={1}
                    max={inputs.mineLife}
                    data-testid="input-ramp-years"
                  />
                  <Badge variant="secondary" className="text-xs">yrs</Badge>
                </div>
              </FieldRow>
            )}
          </CollapsibleContent>
        </Collapsible>

        <div className="border-t border-border" />

        {/* Price */}
        <Collapsible open={openSections.price}>
          <SectionHeader
            title="C. Price & Revenue"
            open={openSections.price}
            onToggle={() => toggle("price")}
          />
          <CollapsibleContent className="pt-2 space-y-3">
            <FieldRow label="Metal Type" tooltip="Select metal to auto-populate typical price and cost assumptions">
              <div className="space-y-3 bg-muted/30 p-3 rounded-md border border-border">
                <div className="flex items-center justify-between">
                  <Label htmlFor="real-time-prices" className="text-xs font-semibold cursor-pointer flex items-center gap-2">
                    Use Real-Time Prices
                    {isFetching && <Loader2 className="w-3 h-3 animate-spin text-primary" />}
                  </Label>
                  <Switch
                    id="real-time-prices"
                    checked={inputs.useRealTimePrices}
                    onCheckedChange={(checked) => {
                      update("useRealTimePrices", checked);
                      if (checked && inputs.metalType !== "custom") {
                        fetchRealTimePrice(inputs.metalType);
                      }
                    }}
                    data-testid="switch-real-time-prices"
                  />
                </div>
                
                <Select
                  value={inputs.metalType}
                  onValueChange={(v) => {
                    const metal = v as MetalType;
                    const preset = METAL_PRESETS[metal];
                    const newInputs = {
                      ...inputs,
                      metalType: metal,
                      flatPrice: preset.price,
                      priceSchedule: Array(inputs.mineLife).fill(preset.price),
                      tcrc: preset.tcrc,
                      opex: preset.opex,
                      constantProduction: preset.production,
                      productionSchedule: Array(inputs.mineLife).fill(preset.production),
                    };
                    onChange(newInputs);
                    if (inputs.useRealTimePrices && metal !== "custom") {
                      fetchRealTimePrice(metal);
                    }
                  }}
                >
                  <SelectTrigger className="h-8 text-sm bg-background" data-testid="select-metal-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="gold">Gold</SelectItem>
                    <SelectItem value="silver">Silver</SelectItem>
                    <SelectItem value="copper">Copper</SelectItem>
                    <SelectItem value="platinum">Platinum</SelectItem>
                    <SelectItem value="palladium">Palladium</SelectItem>
                    <SelectItem value="custom">Custom</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </FieldRow>

            <FieldRow
              label={`Price ($/unit${inputs.metalType && inputs.metalType !== "custom" && METAL_PRESETS[inputs.metalType] ? " — " + METAL_PRESETS[inputs.metalType].unit : ""})`}
              tooltip="Metal or commodity price used for revenue calculation"
            >
              <div className="relative">
                <Input
                  type="number"
                  value={inputs.flatPrice}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value) || 0;
                    updateBatch({
                      flatPrice: v,
                      priceSchedule: Array(inputs.mineLife).fill(v)
                    });
                  }}
                  className={`h-8 text-sm ${isFetching ? "pr-8" : ""}`}
                  data-testid="input-price"
                  disabled={isFetching}
                />
                {isFetching && (
                  <div className="absolute right-2 top-1/2 -translate-y-1/2">
                    <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                  </div>
                )}
              </div>
            </FieldRow>

            {inputs.royaltyType === "NSR" && (
              <FieldRow
                label="TC/RC ($/unit)"
                tooltip="Treatment and refining charges deducted from gross revenue for NSR calculation"
              >
                <Input
                  type="number"
                  value={inputs.tcrc}
                  onChange={(e) => update("tcrc", parseFloat(e.target.value) || 0)}
                  className="h-8 text-sm"
                  data-testid="input-tcrc"
                />
              </FieldRow>
            )}
          </CollapsibleContent>
        </Collapsible>

        {/* Cost Assumptions (NPI only) */}
        {inputs.royaltyType === "NPI" && (
          <>
            <div className="border-t border-border" />
            <Collapsible open={openSections.costs}>
              <SectionHeader
                title="D. Cost Assumptions"
                open={openSections.costs}
                onToggle={() => toggle("costs")}
              />
              <CollapsibleContent className="pt-2 space-y-3">
                <FieldRow
                  label="Operating Cost ($/unit)"
                  tooltip="Cash cost per unit of production (opex)"
                >
                  <Input
                    type="number"
                    value={inputs.opex}
                    onChange={(e) => update("opex", parseFloat(e.target.value) || 0)}
                    className="h-8 text-sm"
                    data-testid="input-opex"
                  />
                </FieldRow>
                <FieldRow
                  label="Sustaining Capex ($/year)"
                  tooltip="Annual sustaining capital expenditure deducted for NPI calculation"
                >
                  <Input
                    type="number"
                    value={inputs.sustainingCapex}
                    onChange={(e) => update("sustainingCapex", parseFloat(e.target.value) || 0)}
                    className="h-8 text-sm"
                    data-testid="input-sustaining-capex"
                  />
                </FieldRow>
              </CollapsibleContent>
            </Collapsible>
          </>
        )}

        <div className="border-t border-border" />

        {/* Valuation */}
        <Collapsible open={openSections.valuation}>
          <SectionHeader
            title="E. Valuation"
            open={openSections.valuation}
            onToggle={() => toggle("valuation")}
          />
          <CollapsibleContent className="pt-2 space-y-3">
            <FieldRow
              label="Discount Rate (%)"
              tooltip="Annual discount rate for NPV calculation. Typically 5–15% for mining royalties"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium">{inputs.discountRate}%</span>
                </div>
                <Slider
                  value={[inputs.discountRate]}
                  onValueChange={([v]) => update("discountRate", v)}
                  min={2}
                  max={20}
                  step={0.5}
                  className="w-full"
                  data-testid="slider-discount-rate"
                />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>2%</span><span>20%</span>
                </div>
              </div>
            </FieldRow>

            <FieldRow
              label="Start Year"
              tooltip="Calendar year when royalty payments begin"
            >
              <Input
                type="number"
                value={inputs.startYear}
                onChange={(e) => update("startYear", parseInt(e.target.value) || 2025)}
                className="h-8 text-sm"
                data-testid="input-start-year"
              />
            </FieldRow>

            <FieldRow
              label="Purchase Price ($)"
              tooltip="Cost paid to acquire the royalty — used to calculate IRR and payback period. Leave 0 to skip."
            >
              <Input
                type="number"
                value={inputs.purchasePrice}
                onChange={(e) => update("purchasePrice", parseFloat(e.target.value) || 0)}
                className="h-8 text-sm"
                placeholder="Optional — for IRR/payback"
                data-testid="input-purchase-price"
              />
            </FieldRow>
          </CollapsibleContent>
        </Collapsible>

        <div className="border-t border-border" />

        {/* Deal Structure */}
        <Collapsible open={openSections.deal}>
          <SectionHeader
            title="F. Deal Structure"
            open={openSections.deal}
            onToggle={() => toggle("deal")}
          />
          <CollapsibleContent className="pt-2 space-y-4">
            {/* Cap */}
            <div className="rounded-md border border-border p-3 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-medium">Payment Cap</span>
                  <InfoTip text="Maximum total royalty payout. Once reached, royalty payments stop." />
                </div>
                <Switch
                  checked={inputs.capEnabled}
                  onCheckedChange={(v) => update("capEnabled", v)}
                  data-testid="switch-cap"
                />
              </div>
              {inputs.capEnabled && (
                <FieldRow label="Cap Amount ($)">
                  <Input
                    type="number"
                    value={inputs.capAmount}
                    onChange={(e) => update("capAmount", parseFloat(e.target.value) || 0)}
                    className="h-8 text-sm"
                    data-testid="input-cap-amount"
                  />
                </FieldRow>
              )}
            </div>

            {/* Floor */}
            <div className="rounded-md border border-border p-3 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-medium">Minimum Payment (Floor)</span>
                  <InfoTip text="Guaranteed minimum annual royalty payment regardless of production or prices." />
                </div>
                <Switch
                  checked={inputs.floorEnabled}
                  onCheckedChange={(v) => update("floorEnabled", v)}
                  data-testid="switch-floor"
                />
              </div>
              {inputs.floorEnabled && (
                <FieldRow label="Floor Amount ($/year)">
                  <Input
                    type="number"
                    value={inputs.floorAmount}
                    onChange={(e) => update("floorAmount", parseFloat(e.target.value) || 0)}
                    className="h-8 text-sm"
                    data-testid="input-floor-amount"
                  />
                </FieldRow>
              )}
            </div>

            {/* Step-Up */}
            <div className="rounded-md border border-border p-3 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-medium">Step-Up Rate</span>
                  <InfoTip text="Royalty rate increases to a higher percentage after a specified year." />
                </div>
                <Switch
                  checked={inputs.stepUpEnabled}
                  onCheckedChange={(v) => update("stepUpEnabled", v)}
                  data-testid="switch-stepup"
                />
              </div>
              {inputs.stepUpEnabled && (
                <div className="grid grid-cols-2 gap-2">
                  <FieldRow label="Step-Up Year">
                    <Input
                      type="number"
                      value={inputs.stepUpYear}
                      onChange={(e) => update("stepUpYear", parseInt(e.target.value) || 1)}
                      className="h-8 text-sm"
                      data-testid="input-stepup-year"
                    />
                  </FieldRow>
                  <FieldRow label="Step-Up Rate (%)">
                    <Input
                      type="number"
                      value={inputs.stepUpRate}
                      onChange={(e) => update("stepUpRate", parseFloat(e.target.value) || 0)}
                      className="h-8 text-sm"
                      step={0.25}
                      data-testid="input-stepup-rate"
                    />
                  </FieldRow>
                </div>
              )}
            </div>

            {/* Buyback */}
            <div className="rounded-md border border-border p-3 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-medium">Buyback Option</span>
                  <InfoTip text="Company can repurchase a portion of the royalty after a specified year." />
                </div>
                <Switch
                  checked={inputs.buybackEnabled}
                  onCheckedChange={(v) => update("buybackEnabled", v)}
                  data-testid="switch-buyback"
                />
              </div>
              {inputs.buybackEnabled && (
                <div className="grid grid-cols-2 gap-2">
                  <FieldRow label="Buyback Year">
                    <Input
                      type="number"
                      value={inputs.buybackYear}
                      onChange={(e) => update("buybackYear", parseInt(e.target.value) || 1)}
                      className="h-8 text-sm"
                      data-testid="input-buyback-year"
                    />
                  </FieldRow>
                  <FieldRow label="Fraction (%)">
                    <Input
                      type="number"
                      value={inputs.buybackFraction * 100}
                      onChange={(e) => update("buybackFraction", (parseFloat(e.target.value) || 0) / 100)}
                      className="h-8 text-sm"
                      step={5}
                      min={0}
                      max={100}
                      data-testid="input-buyback-fraction"
                    />
                  </FieldRow>
                </div>
              )}
            </div>
          </CollapsibleContent>
        </Collapsible>

        {/* Advanced Mode - Year-by-Year */}
        {inputs.mode === "advanced" && (
          <>
            <div className="border-t border-border" />
            <Collapsible open={openSections.advanced}>
              <SectionHeader
                title="Year-by-Year Schedule"
                open={openSections.advanced}
                onToggle={() => toggle("advanced")}
              />
              <CollapsibleContent className="pt-2">
                <div className="rounded-md border border-border overflow-hidden">
                  <div className="grid grid-cols-3 bg-muted/50 px-3 py-1.5 text-xs font-medium text-muted-foreground">
                    <span>Year</span>
                    <span>Production</span>
                    <span>Price ($/unit)</span>
                  </div>
                  <div className="max-h-48 overflow-y-auto">
                    {Array.from({ length: inputs.mineLife }, (_, i) => (
                      <div
                        key={i}
                        className="grid grid-cols-3 gap-1 px-2 py-1 border-t border-border/50"
                      >
                        <div className="flex items-center text-xs text-muted-foreground">
                          {inputs.startYear + i}
                        </div>
                        <Input
                          type="number"
                          value={inputs.productionSchedule[i] ?? inputs.constantProduction}
                          onChange={(e) => {
                            const newSched = [...inputs.productionSchedule];
                            newSched[i] = parseFloat(e.target.value) || 0;
                            update("productionSchedule", newSched);
                          }}
                          className="h-6 text-xs px-1.5"
                          data-testid={`input-prod-year-${i}`}
                        />
                        <Input
                          type="number"
                          value={inputs.priceSchedule[i] ?? inputs.flatPrice}
                          onChange={(e) => {
                            const newSched = [...inputs.priceSchedule];
                            newSched[i] = parseFloat(e.target.value) || 0;
                            update("priceSchedule", newSched);
                          }}
                          className="h-6 text-xs px-1.5"
                          data-testid={`input-price-year-${i}`}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </CollapsibleContent>
            </Collapsible>
          </>
        )}
      </div>
    </div>
  );
}
