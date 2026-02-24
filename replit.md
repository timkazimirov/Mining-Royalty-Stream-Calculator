# RoyaltyStream — Mining Royalty Calculator

## Overview
A professional-grade, single-page web application for calculating and visualizing mining royalty cash flows and valuations. No backend or database is needed — all calculations are performed client-side in real time.

## Architecture
- **Frontend only** — pure React SPA with all logic in the browser
- Recharts for all data visualizations
- Shadcn/ui components throughout
- Wouter for routing

## Key Files
| File | Purpose |
|------|---------|
| `client/src/lib/calculations.ts` | Core calculation engine (royalty math, IRR, NPV, scenarios, sensitivity) |
| `client/src/pages/home.tsx` | Main single-page layout |
| `client/src/components/InputsPanel.tsx` | Left-side inputs panel with all parameter controls |
| `client/src/components/KpiCards.tsx` | Summary KPI card row (6 metrics) |
| `client/src/components/RoyaltyCharts.tsx` | All 6 chart types (bar, area, line, heatmap, waterfall, scenario) |
| `client/src/components/CashFlowTable.tsx` | Year-by-year cash flow table with CSV export |
| `client/src/components/CalculationDrawer.tsx` | Slide-out explanation of calculation methodology |

## Features
- **4 royalty types**: NSR, Gross Revenue, NPI, Per-Unit
- **Simple/Advanced mode**: constant inputs vs. year-by-year schedules
- **Ramp-up options**: none, linear, S-curve
- **Deal structure toggles**: cap, floor, step-up rate, buyback
- **6 charts**: annual cashflow, cumulative, discounted vs undiscounted, sensitivity heatmap (interactive), waterfall breakdown, scenario comparison
- **Sensitivity heatmap**: clickable cells update the model live
- **Scenario comparison**: Bear (−25% price, −15% prod) / Base / Bull (+25% price, +10% prod)
- **Export**: CSV download of cash flow schedule
- **Calculation Steps drawer**: plain-English methodology explanation

## Tech Stack
- React + TypeScript
- Vite
- Tailwind CSS + Shadcn/ui
- Recharts
- TanStack Query (minimal usage, no server calls needed)
- Wouter routing
