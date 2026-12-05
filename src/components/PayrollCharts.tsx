import React, { useEffect, useRef } from 'react';
import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  DoughnutController,
  Filler,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
  type Plugin,
} from 'chart.js';
import type { ThemeMode } from '../types/payroll';
import { formatINR, formatINRCompact } from '../utils/payroll';

Chart.register(
  BarController,
  BarElement,
  DoughnutController,
  ArcElement,
  LineController,
  LineElement,
  PointElement,
  Filler,
  CategoryScale,
  LinearScale,
  Tooltip,
);

interface SalaryOverviewChartProps {
  gross: number;
  inHand: number;
  pf: number;
  labels: [string, string, string];
  theme: ThemeMode;
}

export const SalaryOverviewChart: React.FC<SalaryOverviewChartProps> = ({
  gross,
  inHand,
  pf,
  labels,
  theme,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (chartRef.current) {
      chartRef.current.destroy();
    }

    const isDark = theme === 'dark';
    const tickColor = isDark ? '#9DB3C7' : theme === 'warm' ? '#6C5846' : '#536B7E';
    const gridColor = isDark
      ? 'rgba(157, 179, 199, 0.12)'
      : theme === 'warm'
        ? 'rgba(39, 30, 22, 0.09)'
        : 'rgba(12, 27, 42, 0.08)';
    const labelColor = isDark ? '#F4F9FC' : theme === 'warm' ? '#271E16' : '#0C1B2A';

    const emeraldGrad = ctx.createLinearGradient(0, 0, 0, 180);
    emeraldGrad.addColorStop(0, '#1BF5AD');
    emeraldGrad.addColorStop(1, '#00B876');

    const orangeGrad = ctx.createLinearGradient(0, 0, 0, 180);
    orangeGrad.addColorStop(0, '#FFA347');
    orangeGrad.addColorStop(1, '#F97316');

    const maxVal = Math.max(gross, inHand, pf, 1000);
    const niceStep = maxVal <= 60000 ? 15000 : Math.ceil(maxVal / 4 / 5000) * 5000;
    const suggestedMax = Math.max(niceStep * 4, Math.ceil((maxVal * 1.22) / niceStep) * niceStep);

    const valueLabelsPlugin: Plugin<'bar'> = {
      id: 'topValueLabels',
      afterDatasetsDraw(chart) {
        const { ctx: c } = chart;
        const meta = chart.getDatasetMeta(0);
        c.save();
        c.font = '600 12px "Plus Jakarta Sans", sans-serif';
        c.fillStyle = labelColor;
        c.textAlign = 'center';
        c.textBaseline = 'bottom';
        meta.data.forEach((bar, index) => {
          const val = Number(chart.data.datasets[0].data[index] || 0);
          c.fillText(formatINR(val), bar.x, bar.y - 6);
        });
        c.restore();
      },
    };

    chartRef.current = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            data: [gross, inHand, pf],
            backgroundColor: [emeraldGrad, emeraldGrad, orangeGrad],
            borderRadius: { topLeft: 8, topRight: 8, bottomLeft: 0, bottomRight: 0 },
            borderSkipped: 'bottom',
            barPercentage: 0.62,
            categoryPercentage: 0.78,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 350 },
        layout: {
          padding: { top: 24, right: 6, left: 0, bottom: 0 },
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: isDark ? '#0D1926' : '#1E293B',
            titleColor: '#F8FAFC',
            bodyColor: '#1BF5AD',
            borderColor: '#1C3147',
            borderWidth: 1,
            padding: 10,
            callbacks: {
              label: (context) => ` ${formatINR(Number(context.raw || 0))}`,
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            border: { color: gridColor },
            ticks: {
              color: tickColor,
              font: { size: 12, weight: 500, family: '"Plus Jakarta Sans", sans-serif' },
            },
          },
          y: {
            beginAtZero: true,
            max: suggestedMax,
            border: { display: false },
            grid: { color: gridColor },
            ticks: {
              stepSize: niceStep,
              color: tickColor,
              font: { size: 11, weight: 500, family: '"Plus Jakarta Sans", sans-serif' },
              callback: (value) => {
                const n = Number(value);
                if (n === 0) return '0';
                return formatINRCompact(n).replace('₹', '');
              },
            },
          },
        },
      },
      plugins: [valueLabelsPlugin],
    });

    return () => {
      chartRef.current?.destroy();
    };
  }, [gross, inHand, pf, labels, theme]);

  return (
    <div className="relative h-52 w-full min-w-0 overflow-hidden" data-testid="salary-overview-chart">
      <canvas ref={canvasRef} className="!w-full !max-w-full" aria-label="Salary overview bar chart" role="img" />
    </div>
  );
};

interface AttendanceDonutChartProps {
  present: number;
  absent: number;
  unpaidHoliday: number;
  totalDays: number;
  daysLabel: string;
  theme: ThemeMode;
}

export const AttendanceDonutChart: React.FC<AttendanceDonutChartProps> = ({
  present,
  absent,
  unpaidHoliday,
  totalDays,
  daysLabel,
  theme,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (chartRef.current) {
      chartRef.current.destroy();
    }

    const isDark = theme === 'dark';
    const hasAny = present + absent + unpaidHoliday > 0;

    chartRef.current = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['Present', 'Absent', 'Unpaid Holiday'],
        datasets: [
          {
            data: hasAny ? [present, absent, unpaidHoliday] : [1, 0, 0],
            backgroundColor: hasAny
              ? ['#00E599', '#FF8A2B', '#94A3B8']
              : [isDark ? '#1C3147' : '#D9E5EC', '#FF8A2B', '#94A3B8'],
            borderWidth: 0,
            hoverOffset: 3,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        cutout: '72%',
        rotation: 225,
        animation: { duration: 350 },
        plugins: {
          legend: { display: false },
          tooltip: {
            enabled: hasAny,
            backgroundColor: isDark ? '#0D1926' : '#1E293B',
            padding: 8,
          },
        },
      },
    });

    return () => {
      chartRef.current?.destroy();
    };
  }, [present, absent, unpaidHoliday, theme]);

  return (
    <div className="relative flex h-32 w-32 shrink-0 items-center justify-center" data-testid="attendance-donut-chart">
      <canvas ref={canvasRef} aria-label="Attendance breakdown donut chart" role="img" />
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-num text-2xl font-bold leading-none text-[var(--pt-text)]">
          {totalDays}
        </span>
        <span className="mt-1 text-xs font-medium text-[var(--pt-text-muted)]">{daysLabel}</span>
      </div>
    </div>
  );
};

interface PFProjectionChartProps {
  points: { year: number; balance: number; contributed: number }[];
  theme: ThemeMode;
}

export const PFProjectionChart: React.FC<PFProjectionChartProps> = ({ points, theme }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (chartRef.current) chartRef.current.destroy();

    const isDark = theme === 'dark';
    const tickColor = isDark ? '#9DB3C7' : '#536B7E';
    const gridColor = isDark ? 'rgba(157, 179, 199, 0.1)' : 'rgba(12, 27, 42, 0.08)';

    const areaGrad = ctx.createLinearGradient(0, 0, 0, 200);
    areaGrad.addColorStop(0, 'rgba(0, 229, 153, 0.28)');
    areaGrad.addColorStop(1, 'rgba(0, 229, 153, 0.0)');

    chartRef.current = new Chart(ctx, {
      type: 'line',
      data: {
        labels: points.map((p) => `Y${p.year}`),
        datasets: [
          {
            label: 'Total Corpus',
            data: points.map((p) => p.balance),
            borderColor: '#00E599',
            backgroundColor: areaGrad,
            fill: true,
            tension: 0.35,
            pointRadius: 3,
            pointBackgroundColor: '#00E599',
          },
          {
            label: 'Principal Contributed',
            data: points.map((p) => p.contributed),
            borderColor: '#3B82F6',
            borderDash: [5, 4],
            fill: false,
            tension: 0.35,
            pointRadius: 0,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 300 },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: isDark ? '#0D1926' : '#1E293B',
            callbacks: {
              label: (c) => ` ${c.dataset.label}: ${formatINR(Number(c.raw || 0))}`,
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: tickColor, font: { size: 11 } },
          },
          y: {
            grid: { color: gridColor },
            border: { display: false },
            ticks: {
              color: tickColor,
              font: { size: 11 },
              callback: (v) => formatINRCompact(Number(v)),
            },
          },
        },
      },
    });

    return () => {
      chartRef.current?.destroy();
    };
  }, [points, theme]);

  return (
    <div className="relative h-52 w-full">
      <canvas ref={canvasRef} aria-label="PF growth projection chart" role="img" />
    </div>
  );
};
