import React from 'react';
import { Bar, Doughnut } from 'react-chartjs-2';
import {
  ArcElement, BarElement, CategoryScale, Chart as ChartJS, Legend, LinearScale, Tooltip,
} from 'chart.js';

ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend);
ChartJS.defaults.font.family = "'Segoe UI', system-ui, sans-serif";
ChartJS.defaults.color = '#718096';

export function DayBars({ labels, started, completed, height = 240 }) {
  return (
    <div style={{ height }}>
      <Bar
        data={{ labels, datasets: [
          { label: 'Başlayan', data: started, backgroundColor: '#8EC1FF', borderRadius: 6, maxBarThickness: 26 },
          { label: 'Tamamlanan', data: completed, backgroundColor: '#1677FF', borderRadius: 6, maxBarThickness: 26 },
        ] }}
        options={{
          maintainAspectRatio: false, animation: { duration: 500 },
          plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8 } } },
          scales: { y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: '#EDF2FA' } }, x: { grid: { display: false } } },
        }}
      />
    </div>
  );
}

const COLORS = ['#EF4444', '#F59E0B', '#1677FF', '#94A3B8'];
export function ReasonDonut({ labels, values, height = 240 }) {
  return (
    <div style={{ height }}>
      <Doughnut
        data={{ labels, datasets: [{ data: values, backgroundColor: COLORS, borderWidth: 2, borderColor: '#fff' }] }}
        options={{ maintainAspectRatio: false, cutout: '62%', plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8 } } } }}
      />
    </div>
  );
}
