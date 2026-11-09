import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js'
import { Bar } from 'react-chartjs-2'

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend)

interface ChartProps {
  income: number
  expense: number
  personal: number
}

export function ProfitLossChart({ income, expense, personal }: ChartProps) {
  const data = {
    labels: ['Uang Masuk', 'Uang Keluar', 'Ambil Pribadi'],
    datasets: [
      {
        label: 'Total (Rp)',
        data: [income, expense, personal],
        backgroundColor: [
          '#16a34a', // Hijau Uang Masuk
          '#dc2626', // Merah Uang Keluar
          '#f97316', // Oranye Ambil Pribadi
        ],
        borderRadius: 8,
      },
    ],
  }

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (context: { raw: unknown }) => {
            const val = Number(context.raw) || 0
            return `Rp ${val.toLocaleString('id-ID')}`
          },
        },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          callback: (value: string | number) => {
            const num = Number(value)
            if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(0)} jt`
            if (num >= 1_000) return `${(num / 1_000).toFixed(0)} rb`
            return String(num)
          },
        },
      },
    },
  }

  return (
    <div className="h-56 w-full pt-2">
      <Bar data={data} options={options} />
    </div>
  )
}
