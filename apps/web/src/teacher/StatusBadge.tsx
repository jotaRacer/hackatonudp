import type { CourseStatus } from '../lib/api'

const LABELS: Record<CourseStatus, [string, string]> = {
  DRAFT: ['Sin material', 'bg-slate-100 text-slate-700'],
  REVIEW: ['En revisión', 'bg-amber-100 text-amber-800'],
  GENERATING: ['Generando juegos', 'bg-blue-100 text-blue-800'],
  PUBLISHED: ['Publicado', 'bg-green-100 text-green-800'],
  FAILED: ['Error', 'bg-red-100 text-red-800'],
}

export function StatusBadge({ status }: { status: CourseStatus }) {
  const [label, cls] = LABELS[status]
  return <span className={`text-sm font-semibold rounded-full px-3 py-1 ${cls}`}>{label}</span>
}
