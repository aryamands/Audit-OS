interface Props { compliant: number; partial: number; nonCompliant: number; total: number }

export function ProgressBar({ compliant, partial, nonCompliant, total }: Props) {
  if (total === 0) return <div className="w-full h-2 bg-gray-100 rounded-full" />
  const c = (compliant / total) * 100
  const p = (partial / total) * 100
  const n = (nonCompliant / total) * 100
  return (
    <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden flex">
      <div style={{ width: `${c}%` }} className="h-full bg-green-500 transition-all" />
      <div style={{ width: `${p}%` }} className="h-full bg-amber-400 transition-all" />
      <div style={{ width: `${n}%` }} className="h-full bg-red-500 transition-all" />
    </div>
  )
}
