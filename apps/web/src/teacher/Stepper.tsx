const STEPS = ['Alumno', 'Material', 'Ruta', 'Listo']

export function Stepper({ current }: { current: 1 | 2 | 3 | 4 }) {
  return (
    <ol className="flex items-center gap-2 print:hidden">
      {STEPS.map((label, i) => {
        const n = i + 1
        const state = n < current ? 'done' : n === current ? 'current' : 'todo'
        return (
          <li key={label} className="flex flex-1 items-center gap-2">
            <span className={`grid size-8 shrink-0 place-items-center rounded-full text-sm font-extrabold ${
              state === 'done' ? 'bg-emerald-500 text-white' : state === 'current' ? 'bg-indigo-600 text-white ring-4 ring-indigo-100' : 'bg-slate-200 text-slate-500'}`}>
              {state === 'done' ? '✓' : n}
            </span>
            <span className={`hidden text-sm font-bold sm:inline ${state === 'todo' ? 'text-slate-400' : 'text-slate-800'}`}>{label}</span>
            {n < STEPS.length && <span className={`h-0.5 flex-1 rounded ${n < current ? 'bg-emerald-400' : 'bg-slate-200'}`} />}
          </li>
        )
      })}
    </ol>
  )
}
