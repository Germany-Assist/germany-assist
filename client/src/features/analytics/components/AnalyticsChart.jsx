import React, { useMemo } from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";
import { Line, Bar, Doughnut } from "react-chartjs-2";
import { useT } from "../../../i18n";
import { useTheme } from "../../../contexts/ThemeContext";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
  Filler,
);

// Canvas cannot resolve CSS custom properties, so read the live token values
// from the document whenever the theme changes and hand Chart.js real colours.
const readChannel = (name, fallback) => {
  if (typeof window === "undefined") return fallback;
  const value = window
    .getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
  return value || fallback;
};

function useChartColors() {
  const { resolvedTheme } = useTheme();
  return useMemo(() => {
    // resolvedTheme is read so the token snapshot is recomputed on a switch.
    const themeKey = resolvedTheme;
    if (!themeKey) {
      // Only possible during a server render; the fallbacks below cover it.
    }
    const ink = readChannel("--ink-900", "10 10 10");
    const muted = readChannel("--ink-500", "108 108 108");
    const tokens = [
      ink,
      readChannel("--c-blue-500", "59 130 246"),
      readChannel("--c-teal-600", "13 148 136"),
      readChannel("--c-amber-600", "217 119 6"),
      readChannel("--c-red-600", "220 38 38"),
      readChannel("--c-violet-600", "124 58 237"),
      readChannel("--c-cyan-600", "8 145 178"),
      readChannel("--c-lime-600", "101 163 13"),
    ];
    return {
      ink: `rgb(${ink})`,
      muted: `rgb(${muted})`,
      grid: `rgb(${ink} / 0.10)`,
      paper: `rgb(${readChannel("--paper", "220 230 215")})`,
      palette: tokens.map((channels) => `rgb(${channels})`),
    };
    // resolvedTheme is the dependency: the CSS variables change with the class.
  }, [resolvedTheme]);
}

const soft = (color) => `color-mix(in srgb, ${color} 14%, transparent)`;

const baseOptions = (
  { currency = false, stacked = false } = {},
  colors,
) => ({
  responsive: true,
  maintainAspectRatio: false,
  interaction: { mode: "index", intersect: false },
  plugins: {
    legend: {
      display: false,
      labels: { color: colors.muted, boxWidth: 10, usePointStyle: true },
    },
    tooltip: {
      backgroundColor: colors.ink,
      titleColor: colors.paper,
      bodyColor: colors.paper,
      padding: 10,
      cornerRadius: 8,
      titleFont: { size: 12 },
      bodyFont: { size: 12 },
      callbacks: currency
        ? {
            label: (ctx) =>
              `${ctx.dataset.label || ""}: €${Number(ctx.parsed.y || 0).toLocaleString()}`,
          }
        : undefined,
    },
  },
  scales: {
    x: {
      stacked,
      grid: { display: false },
      ticks: {
        color: colors.muted,
        maxRotation: 0,
        autoSkip: true,
        maxTicksLimit: 10,
      },
    },
    y: {
      stacked,
      beginAtZero: true,
      grid: { color: colors.grid },
      ticks: { color: colors.muted, precision: 0 },
    },
  },
});

const toDataset = (dataset, index, palette) => {
  const color = dataset.borderColor || palette[index % palette.length];
  return {
    ...dataset,
    borderColor: color,
    backgroundColor: dataset.backgroundColor || soft(color),
    borderWidth: dataset.borderWidth ?? 2,
    pointRadius: dataset.pointRadius ?? 0,
    pointHoverRadius: 4,
    tension: 0.35,
    fill: dataset.fill ?? false,
  };
};

export function LineChart({
  labels = [],
  datasets = [],
  height = 260,
  currency = false,
}) {
  const colors = useChartColors();
  if (!labels.length) {
    return <ChartEmpty height={height} />;
  }
  return (
    <div className="relative min-w-0 w-full" style={{ height }}>
      <Line
        data={{
          labels,
          datasets: datasets.map((dataset, index) =>
            toDataset(dataset, index, colors.palette),
          ),
        }}
        options={baseOptions({ currency }, colors)}
      />
    </div>
  );
}

export function BarChart({
  labels = [],
  datasets = [],
  height = 260,
  currency = false,
  stacked = false,
}) {
  const colors = useChartColors();
  if (!labels.length) {
    return <ChartEmpty height={height} />;
  }
  return (
    <div className="relative min-w-0 w-full" style={{ height }}>
      <Bar
        data={{
          labels,
          datasets: datasets.map((dataset, index) =>
            toDataset(dataset, index, colors.palette),
          ),
        }}
        options={baseOptions({ currency, stacked }, colors)}
      />
    </div>
  );
}

export function DoughnutChart({ labels = [], values = [], height = 240 }) {
  const colors = useChartColors();
  if (!labels.length) {
    return <ChartEmpty height={height} />;
  }
  return (
    <div className="relative min-w-0 w-full" style={{ height }}>
      <Doughnut
        data={{
          labels,
          datasets: [
            {
              data: values,
              backgroundColor: labels.map(
                (_, index) => colors.palette[index % colors.palette.length],
              ),
              borderWidth: 0,
            },
          ],
        }}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          cutout: "62%",
          plugins: {
            legend: {
              position: "bottom",
              labels: {
                color: colors.muted,
                boxWidth: 10,
                usePointStyle: true,
                padding: 14,
              },
            },
            tooltip: {
              backgroundColor: colors.ink,
              titleColor: colors.paper,
              bodyColor: colors.paper,
              padding: 10,
              cornerRadius: 8,
            },
          },
        }}
      />
    </div>
  );
}

export function Sparkline({ values = [], color, height = 40 }) {
  const colors = useChartColors();
  if (!values.length) return null;
  const stroke = color || colors.palette[1];
  return (
    <div className="relative min-w-0 w-full" style={{ height }}>
      <Line
        data={{
          labels: values.map((_, index) => index),
          datasets: [
            {
              data: values,
              borderColor: stroke,
              backgroundColor: soft(stroke),
              borderWidth: 1.5,
              pointRadius: 0,
              tension: 0.4,
              fill: true,
            },
          ],
        }}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false }, tooltip: { enabled: false } },
          scales: { x: { display: false }, y: { display: false } },
        }}
      />
    </div>
  );
}

function ChartEmpty({ height }) {
  const t = useT();
  return (
    <div
      className="flex items-center justify-center rounded-xl border border-dashed border-paper-line text-sm text-ink-500"
      style={{ height }}
    >
      {t("analytics.common.noData", "No data for this period yet")}
    </div>
  );
}

export default { LineChart, BarChart, DoughnutChart, Sparkline };
