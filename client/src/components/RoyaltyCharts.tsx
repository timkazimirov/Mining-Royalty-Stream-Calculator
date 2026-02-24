import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
  Cell,
} from "recharts";
import type { YearlyData, RoyaltyInputs } from "@/lib/calculations";
import {
  computeScenarios,
  computeSensitivity,
  getWaterfallData,
  formatCurrency,
  formatNumber,
} from "@/lib/calculations";

function ChartTooltipContent({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { name: string; value: number; color: string }[];
  label?: string | number;
}) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="bg-popover border border-popover-border rounded-md shadow-lg px-3 py-2 text-xs space-y-1">
      {label !== undefined && (
        <div className="font-medium text-foreground mb-1.5">{label}</div>
      )}
      {payload.map((p, i) => (
        <div key={i} className="flex items-center gap-2">
          <span
            className="w-2 h-2 rounded-full flex-shrink-0"
            style={{ backgroundColor: p.color }}
          />
          <span className="text-muted-foreground">{p.name}:</span>
          <span className="font-medium text-foreground tabular-nums">
            {formatCurrency(p.value, true)}
          </span>
        </div>
      ))}
    </div>
  );
}

const CHART_COLORS = {
  primary: "hsl(210, 85%, 42%)",
  primaryLight: "hsl(210, 85%, 65%)",
  chart2: "hsl(195, 70%, 38%)",
  chart3: "hsl(225, 65%, 50%)",
  bull: "hsl(148, 55%, 40%)",
  bear: "hsl(0, 68%, 50%)",
  muted: "hsl(210, 8%, 70%)",
};

// --- Annual Cash Flow Chart ---
function AnnualCashFlowChart({
  data,
  startYear,
}: {
  data: YearlyData[];
  startYear: number;
}) {
  const chartData = data.map((d) => ({
    year: `${startYear + d.year - 1}`,
    "Royalty Payment": d.royaltyPayment,
    Production: d.production,
    Price: d.price,
    Revenue: d.revenue,
  }));

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-sm font-semibold">Annual Royalty Cash Flow</CardTitle>
          <Badge variant="secondary" className="text-xs">Column</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={chartData} margin={{ top: 4, right: 8, left: 8, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
            <XAxis
              dataKey="year"
              tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
              tickLine={false}
              axisLine={false}
              interval="preserveStartEnd"
            />
            <YAxis
              tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) => formatCurrency(v, true)}
              width={56}
            />
            <Tooltip
              content={({ active, payload, label }) => {
                if (!active || !payload || !payload.length) return null;
                const row = data.find(
                  (d) => `${startYear + d.year - 1}` === label
                );
                return (
                  <div className="bg-popover border border-popover-border rounded-md shadow-lg px-3 py-2 text-xs space-y-1 min-w-[160px]">
                    <div className="font-semibold text-foreground mb-1.5">{label}</div>
                    {row && (
                      <>
                        <div className="flex justify-between gap-4">
                          <span className="text-muted-foreground">Production</span>
                          <span className="font-medium tabular-nums">{formatNumber(row.production, 0)}</span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-muted-foreground">Price</span>
                          <span className="font-medium tabular-nums">{formatCurrency(row.price)}</span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-muted-foreground">Revenue</span>
                          <span className="font-medium tabular-nums">{formatCurrency(row.revenue, true)}</span>
                        </div>
                        <div className="border-t border-border mt-1 pt-1 flex justify-between gap-4">
                          <span className="text-muted-foreground">Royalty</span>
                          <span className="font-semibold text-primary tabular-nums">{formatCurrency(row.royaltyPayment, true)}</span>
                        </div>
                      </>
                    )}
                  </div>
                );
              }}
            />
            <Bar
              dataKey="Royalty Payment"
              fill={CHART_COLORS.primary}
              radius={[2, 2, 0, 0]}
              maxBarSize={28}
            />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

// --- Cumulative Royalty Curve ---
function CumulativeRoyaltyChart({
  data,
  startYear,
  capEnabled,
  capAmount,
}: {
  data: YearlyData[];
  startYear: number;
  capEnabled: boolean;
  capAmount: number;
}) {
  const chartData = data.map((d) => ({
    year: `${startYear + d.year - 1}`,
    Cumulative: d.cumulative,
  }));

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-sm font-semibold">Cumulative Royalties</CardTitle>
          <Badge variant="secondary" className="text-xs">Line</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={chartData} margin={{ top: 4, right: 8, left: 8, bottom: 0 }}>
            <defs>
              <linearGradient id="cumulativeGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={CHART_COLORS.primary} stopOpacity={0.15} />
                <stop offset="95%" stopColor={CHART_COLORS.primary} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
            <XAxis
              dataKey="year"
              tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
              tickLine={false}
              axisLine={false}
              interval="preserveStartEnd"
            />
            <YAxis
              tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) => formatCurrency(v, true)}
              width={56}
            />
            <Tooltip content={<ChartTooltipContent />} />
            {capEnabled && (
              <ReferenceLine
                y={capAmount}
                stroke="hsl(0, 68%, 50%)"
                strokeDasharray="4 4"
                label={{
                  value: "Cap",
                  position: "insideTopRight",
                  fontSize: 10,
                  fill: "hsl(0, 68%, 50%)",
                }}
              />
            )}
            <Area
              type="monotone"
              dataKey="Cumulative"
              stroke={CHART_COLORS.primary}
              strokeWidth={2}
              fill="url(#cumulativeGrad)"
              dot={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

// --- Discounted vs Undiscounted ---
function DiscountedComparisonChart({
  data,
  startYear,
}: {
  data: YearlyData[];
  startYear: number;
}) {
  const chartData = data.map((d) => ({
    year: `${startYear + d.year - 1}`,
    Undiscounted: d.royaltyPayment,
    Discounted: d.discountedPayment,
  }));

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-sm font-semibold">Discounted vs Undiscounted</CardTitle>
          <Badge variant="secondary" className="text-xs">Area</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={chartData} margin={{ top: 4, right: 8, left: 8, bottom: 0 }}>
            <defs>
              <linearGradient id="undiscountedGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={CHART_COLORS.muted} stopOpacity={0.25} />
                <stop offset="95%" stopColor={CHART_COLORS.muted} stopOpacity={0} />
              </linearGradient>
              <linearGradient id="discountedGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={CHART_COLORS.primary} stopOpacity={0.3} />
                <stop offset="95%" stopColor={CHART_COLORS.primary} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
            <XAxis
              dataKey="year"
              tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
              tickLine={false}
              axisLine={false}
              interval="preserveStartEnd"
            />
            <YAxis
              tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) => formatCurrency(v, true)}
              width={56}
            />
            <Tooltip content={<ChartTooltipContent />} />
            <Legend
              wrapperStyle={{ fontSize: 11, paddingTop: 8 }}
              iconType="circle"
              iconSize={8}
            />
            <Area
              type="monotone"
              dataKey="Undiscounted"
              stroke={CHART_COLORS.muted}
              strokeWidth={1.5}
              fill="url(#undiscountedGrad)"
              strokeDasharray="4 2"
              dot={false}
            />
            <Area
              type="monotone"
              dataKey="Discounted"
              stroke={CHART_COLORS.primary}
              strokeWidth={2}
              fill="url(#discountedGrad)"
              dot={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

// --- Sensitivity Heatmap ---
const PRICE_OFFSETS = [-30, -20, -10, 0, 10, 20, 30];
const DISCOUNT_RATES = [5, 6, 7, 8, 10, 12, 15];

function SensitivityHeatmap({
  inputs,
  onCellClick,
}: {
  inputs: RoyaltyInputs;
  onCellClick: (price: number, dr: number) => void;
}) {
  const [selectedCell, setSelectedCell] = useState<{ pi: number; di: number } | null>(null);
  const matrix = computeSensitivity(inputs, PRICE_OFFSETS, DISCOUNT_RATES);

  const allValues = matrix.flat();
  const minVal = Math.min(...allValues);
  const maxVal = Math.max(...allValues);

  const getCellColor = (value: number) => {
    if (maxVal === minVal) return "hsl(210, 40%, 50%)";
    const ratio = (value - minVal) / (maxVal - minVal);
    const hue = 210 + ratio * 15;
    const lightness = 75 - ratio * 40;
    return `hsl(${hue}, 60%, ${lightness}%)`;
  };

  const getTextColor = (value: number) => {
    if (maxVal === minVal) return "#fff";
    const ratio = (value - minVal) / (maxVal - minVal);
    return ratio > 0.55 ? "#fff" : "hsl(var(--foreground))";
  };

  return (
    <Card className="col-span-1 md:col-span-2">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-2">
          <div>
            <CardTitle className="text-sm font-semibold">NPV Sensitivity Heatmap</CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">
              Click a cell to apply that price/discount scenario
            </p>
          </div>
          <Badge variant="secondary" className="text-xs">Interactive</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <div className="min-w-[460px]">
            <div className="flex items-center mb-2">
              <div className="w-14 text-xs text-muted-foreground text-right pr-2">DR ↓ / Price →</div>
              {PRICE_OFFSETS.map((po) => (
                <div key={po} className="flex-1 text-center text-xs text-muted-foreground font-medium">
                  {po > 0 ? `+${po}%` : `${po}%`}
                </div>
              ))}
            </div>
            {DISCOUNT_RATES.map((dr, di) => (
              <div key={dr} className="flex items-center mb-1">
                <div className="w-14 text-xs text-muted-foreground text-right pr-2 flex-shrink-0">
                  {dr}%
                </div>
                {PRICE_OFFSETS.map((po, pi) => {
                  const value = matrix[di][pi];
                  const isSelected = selectedCell?.pi === pi && selectedCell?.di === di;
                  const isBase = po === 0 && dr === inputs.discountRate;
                  return (
                    <button
                      key={pi}
                      data-testid={`heatmap-cell-${di}-${pi}`}
                      onClick={() => {
                        setSelectedCell({ pi, di });
                        onCellClick(inputs.flatPrice * (1 + po / 100), dr);
                      }}
                      className="flex-1 mx-0.5 rounded-sm transition-all"
                      style={{
                        backgroundColor: getCellColor(value),
                        color: getTextColor(value),
                        outline: isSelected ? "2px solid hsl(var(--ring))" : isBase ? "1.5px dashed hsl(var(--foreground))" : "none",
                        outlineOffset: "1px",
                        padding: "6px 2px",
                        fontSize: "10px",
                        fontWeight: "500",
                        fontVariantNumeric: "tabular-nums",
                        minWidth: 0,
                      }}
                    >
                      {formatCurrency(value, true)}
                    </button>
                  );
                })}
              </div>
            ))}
            <div className="flex items-center mt-3 gap-3">
              <div className="flex items-center gap-1.5">
                <div
                  className="w-16 h-2 rounded-full"
                  style={{
                    background: `linear-gradient(to right, ${getCellColor(minVal)}, ${getCellColor(maxVal)})`,
                  }}
                />
                <div className="flex justify-between w-16 text-xs text-muted-foreground">
                  <span>{formatCurrency(minVal, true)}</span>
                </div>
                <span className="text-xs text-muted-foreground">→</span>
                <span className="text-xs text-muted-foreground">{formatCurrency(maxVal, true)}</span>
              </div>
              <div className="flex items-center gap-1.5 ml-auto">
                <div className="w-3 h-3 border border-foreground/40 border-dashed rounded-sm" />
                <span className="text-xs text-muted-foreground">Base case</span>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// --- Waterfall Chart ---
function WaterfallBreakdown({ data, inputs }: { data: YearlyData[]; inputs: RoyaltyInputs }) {
  const waterfallData = getWaterfallData(inputs, data);

  if (waterfallData.length === 0) return null;

  const maxVal = Math.max(...waterfallData.map((d) => Math.abs(d.value) + d.start));

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-2">
          <div>
            <CardTitle className="text-sm font-semibold">Royalty Derivation</CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">Average annual breakdown</p>
          </div>
          <Badge variant="secondary" className="text-xs">Waterfall</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {waterfallData.map((item, i) => {
            const barWidth = (Math.abs(item.value) / maxVal) * 100;
            const isNeg = item.value < 0;
            return (
              <div key={i} className="flex items-center gap-3">
                <div className="text-xs text-muted-foreground w-28 flex-shrink-0 truncate text-right">
                  {item.name}
                </div>
                <div className="flex-1 h-6 rounded-sm bg-muted/40 relative overflow-hidden">
                  <div
                    className="absolute top-0 h-full rounded-sm transition-all duration-300"
                    style={{
                      width: `${barWidth}%`,
                      backgroundColor: isNeg
                        ? "hsl(0, 68%, 50%)"
                        : i === 0
                        ? CHART_COLORS.muted
                        : i === waterfallData.length - 1
                        ? CHART_COLORS.primary
                        : CHART_COLORS.chart2,
                    }}
                  />
                </div>
                <div className="text-xs font-medium tabular-nums w-20 flex-shrink-0 text-right">
                  {formatCurrency(item.value, true)}
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

// --- Scenario Comparison ---
function ScenarioComparisonChart({
  inputs,
}: {
  inputs: RoyaltyInputs;
}) {
  const scenarios = computeScenarios(inputs);
  const maxLen = Math.max(
    scenarios.base.length,
    scenarios.bear.length,
    scenarios.bull.length
  );

  const chartData = Array.from({ length: maxLen }, (_, i) => ({
    year: `${inputs.startYear + i}`,
    Base: scenarios.base[i]?.royaltyPayment ?? null,
    Bear: scenarios.bear[i]?.royaltyPayment ?? null,
    Bull: scenarios.bull[i]?.royaltyPayment ?? null,
  }));

  return (
    <Card className="col-span-1 md:col-span-2">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-2">
          <div>
            <CardTitle className="text-sm font-semibold">Scenario Comparison</CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">
              Bear: −25% price, −15% production &nbsp;·&nbsp; Bull: +25% price, +10% production
            </p>
          </div>
          <Badge variant="secondary" className="text-xs">Multi-Line</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={240}>
          <LineChart data={chartData} margin={{ top: 4, right: 8, left: 8, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
            <XAxis
              dataKey="year"
              tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
              tickLine={false}
              axisLine={false}
              interval="preserveStartEnd"
            />
            <YAxis
              tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) => formatCurrency(v, true)}
              width={56}
            />
            <Tooltip content={<ChartTooltipContent />} />
            <Legend
              wrapperStyle={{ fontSize: 11, paddingTop: 8 }}
              iconType="circle"
              iconSize={8}
            />
            <Line
              type="monotone"
              dataKey="Bear"
              stroke={CHART_COLORS.bear}
              strokeWidth={1.5}
              strokeDasharray="4 2"
              dot={false}
              connectNulls
            />
            <Line
              type="monotone"
              dataKey="Base"
              stroke={CHART_COLORS.primary}
              strokeWidth={2.5}
              dot={false}
              connectNulls
            />
            <Line
              type="monotone"
              dataKey="Bull"
              stroke={CHART_COLORS.bull}
              strokeWidth={1.5}
              strokeDasharray="4 2"
              dot={false}
              connectNulls
            />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

// --- Main Charts Container ---
interface RoyaltyChartsProps {
  data: YearlyData[];
  inputs: RoyaltyInputs;
  onSensitivityCellClick: (price: number, dr: number) => void;
}

export function RoyaltyCharts({ data, inputs, onSensitivityCellClick }: RoyaltyChartsProps) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <AnnualCashFlowChart data={data} startYear={inputs.startYear} />
        <CumulativeRoyaltyChart
          data={data}
          startYear={inputs.startYear}
          capEnabled={inputs.capEnabled}
          capAmount={inputs.capAmount}
        />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <DiscountedComparisonChart data={data} startYear={inputs.startYear} />
        <WaterfallBreakdown data={data} inputs={inputs} />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <SensitivityHeatmap inputs={inputs} onCellClick={onSensitivityCellClick} />
        <ScenarioComparisonChart inputs={inputs} />
      </div>
    </div>
  );
}
