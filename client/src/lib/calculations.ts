export type RoyaltyType = "NSR" | "GRR" | "NPI" | "PerUnit";
export type RampUpMode = "none" | "linear" | "scurve";
export type ScenarioKey = "base" | "bear" | "bull";
export type MetalType = "gold" | "silver" | "copper" | "platinum" | "palladium" | "custom";

export interface RoyaltyInputs {
  royaltyType: RoyaltyType;
  royaltyRate: number;
  mineLife: number;
  mode: "simple" | "advanced";

  metalType: MetalType;
  constantProduction: number;
  flatPrice: number;
  productionSchedule: number[];
  priceSchedule: number[];

  payableFactor: number;
  tcrc: number;

  opex: number;
  sustainingCapex: number;

  discountRate: number;
  startYear: number;

  rampUp: RampUpMode;
  rampUpYears: number;

  capEnabled: boolean;
  capAmount: number;
  floorEnabled: boolean;
  floorAmount: number;
  stepUpEnabled: boolean;
  stepUpYear: number;
  stepUpRate: number;
  buybackEnabled: boolean;
  buybackYear: number;
  buybackFraction: number;
  buybackAmount: number;

  purchasePrice: number;
  useRealTimePrices: boolean;
}

export interface YearlyData {
  year: number;
  production: number;
  price: number;
  revenue: number;
  royaltyBase: number;
  royaltyPayment: number;
  discountedPayment: number;
  cumulative: number;
  cumulativeDiscounted: number;
}

export interface RoyaltySummary {
  totalUndiscounted: number;
  npv: number;
  irr: number | null;
  paybackYear: number | null;
  averageAnnual: number;
  peakAnnual: number;
  peakYear: number;
}

function applyRampUp(
  year: number,
  rampUpYears: number,
  mode: RampUpMode
): number {
  if (mode === "none" || year > rampUpYears) return 1;
  if (rampUpYears === 0) return 1;
  const t = year / rampUpYears;
  if (mode === "linear") return t;
  const s = 1 / (1 + Math.exp(-10 * (t - 0.5)));
  const s0 = 1 / (1 + Math.exp(-10 * (0 - 0.5)));
  const s1 = 1 / (1 + Math.exp(-10 * (1 - 0.5)));
  return (s - s0) / (s1 - s0);
}

export function computeYearlyData(inputs: RoyaltyInputs): YearlyData[] {
  const {
    royaltyType,
    royaltyRate,
    mineLife,
    mode,
    constantProduction,
    flatPrice,
    productionSchedule,
    priceSchedule,
    payableFactor,
    tcrc,
    opex,
    sustainingCapex,
    discountRate,
    startYear,
    rampUp,
    rampUpYears,
    capEnabled,
    capAmount,
    floorEnabled,
    floorAmount,
    stepUpEnabled,
    stepUpYear,
    stepUpRate,
    buybackEnabled,
    buybackYear,
    buybackFraction,
  } = inputs;

  const years = Array.from({ length: mineLife }, (_, i) => i + 1);
  const data: YearlyData[] = [];
  let cumulative = 0;
  let cumulativeDiscounted = 0;
  let capReached = false;

  const effectiveRate = (year: number) => {
    if (!stepUpEnabled) return royaltyRate / 100;
    return year >= stepUpYear ? stepUpRate / 100 : royaltyRate / 100;
  };

  const effectiveBuybackFraction = (year: number): number => {
    if (!buybackEnabled) return 1;
    return year >= buybackYear ? 1 - buybackFraction : 1;
  };

  for (const year of years) {
    const rampFactor =
      rampUp !== "none" ? applyRampUp(year, rampUpYears, rampUp) : 1;
    const rawProduction =
      mode === "advanced" && productionSchedule.length >= year
        ? productionSchedule[year - 1]
        : constantProduction;
    const production = rawProduction * rampFactor;

    const price =
      mode === "advanced" && priceSchedule.length >= year
        ? priceSchedule[year - 1]
        : flatPrice;

    const payableProduction = production * payableFactor;
    const revenue = payableProduction * price;

    let royaltyBase = 0;
    let royaltyPayment = 0;

    const rate = effectiveRate(year);
    const bFrac = effectiveBuybackFraction(year);

    if (royaltyType === "NSR") {
      const nsr = payableProduction * Math.max(0, price - tcrc);
      royaltyBase = nsr;
      royaltyPayment = nsr * rate * bFrac;
    } else if (royaltyType === "GRR") {
      royaltyBase = revenue;
      royaltyPayment = revenue * rate * bFrac;
    } else if (royaltyType === "NPI") {
      const netProfit = revenue - opex * production - sustainingCapex;
      royaltyBase = Math.max(0, netProfit);
      royaltyPayment = Math.max(0, netProfit) * rate * bFrac;
    } else if (royaltyType === "PerUnit") {
      royaltyBase = production;
      royaltyPayment = production * (royaltyRate / 1) * bFrac;
    }

    if (floorEnabled) {
      royaltyPayment = Math.max(royaltyPayment, floorAmount);
    }

    if (capEnabled && !capReached) {
      if (cumulative + royaltyPayment >= capAmount) {
        royaltyPayment = capAmount - cumulative;
        capReached = true;
      }
    } else if (capEnabled && capReached) {
      royaltyPayment = 0;
    }

    const calendarYear = startYear + year - 1;
    const discountFactor = Math.pow(1 + discountRate / 100, -(calendarYear - startYear + 1));
    const discountedPayment = royaltyPayment * discountFactor;

    cumulative += royaltyPayment;
    cumulativeDiscounted += discountedPayment;

    data.push({
      year,
      production,
      price,
      revenue,
      royaltyBase,
      royaltyPayment,
      discountedPayment,
      cumulative,
      cumulativeDiscounted,
    });
  }

  return data;
}

export function computeSummary(
  data: YearlyData[],
  inputs: RoyaltyInputs
): RoyaltySummary {
  const totalUndiscounted = data[data.length - 1]?.cumulative ?? 0;
  const npv = data.reduce((sum, d) => sum + d.discountedPayment, 0);

  const averageAnnual =
    data.length > 0 ? totalUndiscounted / data.length : 0;
  const peakRow = data.reduce(
    (max, d) => (d.royaltyPayment > max.royaltyPayment ? d : max),
    data[0] ?? { royaltyPayment: 0, year: 0 }
  );
  const peakAnnual = peakRow?.royaltyPayment ?? 0;
  const peakYear = peakRow?.year ?? 0;

  let irr: number | null = null;
  let paybackYear: number | null = null;

  if (inputs.purchasePrice > 0) {
    const flows = [-inputs.purchasePrice, ...data.map((d) => d.royaltyPayment)];
    irr = computeIRR(flows);

    let cumulative = 0;
    for (const d of data) {
      cumulative += d.royaltyPayment;
      if (cumulative >= inputs.purchasePrice) {
        paybackYear = d.year;
        break;
      }
    }
  }

  return {
    totalUndiscounted,
    npv,
    irr,
    paybackYear,
    averageAnnual,
    peakAnnual,
    peakYear,
  };
}

function computeIRR(cashFlows: number[]): number | null {
  const maxIter = 1000;
  const tol = 1e-7;
  let rate = 0.1;

  for (let i = 0; i < maxIter; i++) {
    let npv = 0;
    let dnpv = 0;
    for (let t = 0; t < cashFlows.length; t++) {
      const disc = Math.pow(1 + rate, t);
      npv += cashFlows[t] / disc;
      dnpv -= (t * cashFlows[t]) / (disc * (1 + rate));
    }
    if (Math.abs(dnpv) < 1e-15) return null;
    const newRate = rate - npv / dnpv;
    if (Math.abs(newRate - rate) < tol) return newRate * 100;
    rate = newRate;
    if (rate < -0.999) return null;
  }
  return null;
}

export function computeSensitivity(
  inputs: RoyaltyInputs,
  priceOffsets: number[],
  discountRates: number[]
): number[][] {
  return discountRates.map((dr) =>
    priceOffsets.map((po) => {
      const modifiedInputs: RoyaltyInputs = {
        ...inputs,
        flatPrice: inputs.flatPrice * (1 + po / 100),
        priceSchedule: inputs.priceSchedule.map((p) => p * (1 + po / 100)),
        discountRate: dr,
      };
      const data = computeYearlyData(modifiedInputs);
      return data.reduce((sum, d) => sum + d.discountedPayment, 0);
    })
  );
}

export function computeScenarios(
  baseInputs: RoyaltyInputs
): Record<ScenarioKey, YearlyData[]> {
  const bear: RoyaltyInputs = {
    ...baseInputs,
    flatPrice: baseInputs.flatPrice * 0.75,
    constantProduction: baseInputs.constantProduction * 0.85,
    priceSchedule: baseInputs.priceSchedule.map((p) => p * 0.75),
    productionSchedule: baseInputs.productionSchedule.map((p) => p * 0.85),
  };
  const bull: RoyaltyInputs = {
    ...baseInputs,
    flatPrice: baseInputs.flatPrice * 1.25,
    constantProduction: baseInputs.constantProduction * 1.1,
    priceSchedule: baseInputs.priceSchedule.map((p) => p * 1.25),
    productionSchedule: baseInputs.productionSchedule.map((p) => p * 1.1),
  };
  return {
    base: computeYearlyData(baseInputs),
    bear: computeYearlyData(bear),
    bull: computeYearlyData(bull),
  };
}

export function getWaterfallData(
  inputs: RoyaltyInputs,
  data: YearlyData[]
): { name: string; value: number; start: number; type: "positive" | "negative" | "total" }[] {
  if (data.length === 0) return [];

  const avgRevenue = data.reduce((s, d) => s + d.revenue, 0) / data.length;
  const avgRoyaltyBase = data.reduce((s, d) => s + d.royaltyBase, 0) / data.length;
  const avgRoyalty = data.reduce((s, d) => s + d.royaltyPayment, 0) / data.length;

  if (inputs.royaltyType === "NSR") {
    const avgTcrcDeduction = data.reduce(
      (s, d) => s + d.production * inputs.payableFactor * inputs.tcrc,
      0
    ) / data.length;
    return [
      { name: "Revenue", value: avgRevenue, start: 0, type: "total" },
      { name: "TC/RC Deduction", value: -avgTcrcDeduction, start: avgRevenue, type: "negative" },
      { name: "NSR Base", value: avgRoyaltyBase, start: 0, type: "total" },
      { name: "Royalty Payment", value: avgRoyalty, start: 0, type: "total" },
    ];
  } else if (inputs.royaltyType === "NPI") {
    const avgOpex = data.reduce((s, d) => s + d.production * inputs.opex, 0) / data.length;
    return [
      { name: "Revenue", value: avgRevenue, start: 0, type: "total" },
      { name: "Operating Costs", value: -avgOpex, start: avgRevenue, type: "negative" },
      { name: "Sust. Capex", value: -inputs.sustainingCapex, start: avgRevenue - avgOpex, type: "negative" },
      { name: "Net Profit", value: avgRoyaltyBase, start: 0, type: "total" },
      { name: "Royalty Payment", value: avgRoyalty, start: 0, type: "total" },
    ];
  } else {
    return [
      { name: "Revenue", value: avgRevenue, start: 0, type: "total" },
      { name: "Royalty Base", value: avgRoyaltyBase, start: 0, type: "total" },
      { name: "Royalty Payment", value: avgRoyalty, start: 0, type: "total" },
    ];
  }
}

export function formatCurrency(value: number, compact = false): string {
  if (compact) {
    if (Math.abs(value) >= 1e9) return `$${(value / 1e9).toFixed(2)}B`;
    if (Math.abs(value) >= 1e6) return `$${(value / 1e6).toFixed(2)}M`;
    if (Math.abs(value) >= 1e3) return `$${(value / 1e3).toFixed(1)}K`;
    return `$${value.toFixed(0)}`;
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatNumber(value: number, decimals = 2): string {
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export const METAL_PRESETS: Record<MetalType, { price: number; tcrc: number; opex: number; production: number; unit: string }> = {
  gold: { price: 1950, tcrc: 30, opex: 800, production: 200000, unit: "oz" },
  silver: { price: 24, tcrc: 1.5, opex: 12, production: 3000000, unit: "oz" },
  copper: { price: 8500, tcrc: 150, opex: 3500, production: 50000, unit: "t" },
  platinum: { price: 950, tcrc: 45, opex: 1200, production: 100000, unit: "oz" },
  palladium: { price: 1000, tcrc: 50, opex: 1300, production: 80000, unit: "oz" },
  custom: { price: 1950, tcrc: 30, opex: 800, production: 200000, unit: "units" },
};

export const DEFAULT_INPUTS: RoyaltyInputs = {
  royaltyType: "NSR",
  royaltyRate: 2.0,
  mineLife: 15,
  mode: "simple",

  metalType: "gold",
  constantProduction: 200000,
  flatPrice: 1950,
  productionSchedule: Array(15).fill(200000),
  priceSchedule: Array(15).fill(1950),

  payableFactor: 0.995,
  tcrc: 30,

  opex: 800,
  sustainingCapex: 5000000,

  discountRate: 8,
  startYear: new Date().getFullYear(),

  rampUp: "linear",
  rampUpYears: 2,

  capEnabled: false,
  capAmount: 100000000,
  floorEnabled: false,
  floorAmount: 500000,
  stepUpEnabled: false,
  stepUpYear: 5,
  stepUpRate: 3.0,
  buybackEnabled: false,
  buybackYear: 5,
  buybackFraction: 0.5,
  buybackAmount: 10000000,

  purchasePrice: 0,
  useRealTimePrices: false,
};
