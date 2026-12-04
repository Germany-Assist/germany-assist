import React from "react";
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

const INK = "#0f172a";
const MUTED = "#64748b";
const GRID = "rgba(15, 23, 42, 0.08)";
const PALETTE = [
  "#0f172a",
  "#2563eb",
  "#0d9488",
  "#d97706",
  "#dc2626",
  "#7c3aed",
  "#0891b2",
  "#65a30d",
];

const baseOptions = ({ currency = false, stacked = false } = {}) => ({
  responsive: true,
  maintainAspectRatio: false,
  interaction: { mode: "index", intersect: false },
  plugins: {
    legend: {
      display: false,
      labels: { color: MUTED, boxWidth: 10, usePointStyle: true },
    },
    tooltip: {
      backgroundColor: INK,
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
      ticks: { color: MUTED, maxRotation: 0, autoSkip: true, maxTicksLimit: 10 },
    },
    y: {
      stacked,
      beginAtZero: true,
      grid: { color: GRID },
      ticks: { color: MUTED, precision: 0 },
    },
  },
});

const toDataset = (dataset, index) => ({
  ...dataset,
  borderColor: dataset.borderColor || PALETTE[index % PALETTE.length],
  backgroundColor:
    dataset.backgroundColor || `${PALETTE[index % PALETTE.length]}22`,
  borderWidth: dataset.borderWidth ?? 2,
  pointRadius: dataset.pointRadius ?? 0,
  pointHoverRadius: 4,
  tension: 0.35,
  fill: dataset.fill ?? false,
});

export function LineChart({
  labels = [],
  datasets = [],
  height = 260,
  currency = false,
}) {
  if (!labels.length) {
    return <ChartEmpty height={height} />;
  }
  return (
    <div style={{ height }}>
      <Line
        data={{ labels, datasets: datasets.map(toDataset) }}
        options={baseOptions({ currency })}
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
  if (!labels.length) {
    return <ChartEmpty height={height} />;
  }
  return (
    <div style={{ height }}>
      <Bar
        data={{ labels, datasets: datasets.map(toDataset) }}
        options={baseOptions({ currency, stacked })}
      />
    </div>
  );
}

export function DoughnutChart({ labels = [], values = [], height = 240 }) {
  if (!labels.length) {
    return <ChartEmpty height={height} />;
  }
  return (
    <div style={{ height }}>
      <Doughnut
        data={{
          labels,
          datasets: [
            {
              data: values,
              backgroundColor: labels.map(
                (_, index) => PALETTE[index % PALETTE.length],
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
                color: MUTED,
                boxWidth: 10,
                usePointStyle: true,
                padding: 14,
              },
            },
            tooltip: {
              backgroundColor: INK,
              padding: 10,
              cornerRadius: 8,
            },
          },
        }}
      />
    </div>
  );
}

export function Sparkline({ values = [], color = "#2563eb", height = 40 }) {
  if (!values.length) return null;
  return (
    <div style={{ height }}>
      <Line
        data={{
          labels: values.map((_, index) => index),
          datasets: [
            {
              data: values,
              borderColor: color,
              backgroundColor: `${color}22`,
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
