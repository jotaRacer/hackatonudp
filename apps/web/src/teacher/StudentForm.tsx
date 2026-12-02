import { SUPPORT_LABELS, type StudentInput, type Support } from '@hackaton/shared'
import { AVATARS } from '../lib/labels'
import { Field, inputCls } from '../ui'

export const emptyStudent: StudentInput = { name: '', grade: 2, avatar: '🦊', characteristics: '', supports: ['voz', 'sesiones-cortas'] }

export function StudentForm({ value, onChange }: { value: StudentInput; onChange: (v: StudentInput) => void }) {
  const set = (patch: Partial<StudentInput>) => onChange({ ...value, ...patch })
  const toggle = (s: Support) =>
    set({ supports: value.supports.includes(s) ? value.supports.filter((x) => x !== s) : [...value.supports, s] })

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div className="space-y-5">
        <Field label="Nombre del alumno">
          <input required autoFocus className={inputCls} placeholder="Ej: Tomás" value={value.name} onChange={(e) => set({ name: e.target.value })} />
        </Field>
        <Field label="Curso">
          <div className="grid grid-cols-4 gap-2">
            {[1, 2, 3, 4].map((g) => (
              <button type="button" key={g} onClick={() => set({ grade: g })}
                className={`rounded-xl border py-2.5 font-bold transition ${value.grade === g ? 'border-indigo-500 bg-indigo-50 text-indigo-700 ring-4 ring-indigo-100' : 'border-slate-200 bg-white hover:bg-slate-50'}`}>
                {g}° básico
              </button>
            ))}
          </div>
        </Field>
        <Field label="Avatar" hint="El niño lo verá en su mapa.">
          <div className="flex flex-wrap gap-2">
            {AVATARS.map((a) => (
              <button type="button" key={a} onClick={() => set({ avatar: a })}
                className={`grid size-11 place-items-center rounded-xl text-2xl transition ${value.avatar === a ? 'bg-indigo-100 ring-2 ring-indigo-500' : 'bg-slate-100 hover:bg-slate-200'}`}>
                {a}
              </button>
            ))}
          </div>
        </Field>
      </div>
      <div className="space-y-5">
        <Field label="¿Cómo es este alumno?" hint="Intereses, cómo aprende mejor, qué le cuesta, qué lo motiva. La IA lo usa para personalizar sus juegos.">
          <textarea rows={6} className={inputCls} value={value.characteristics} onChange={(e) => set({ characteristics: e.target.value })}
            placeholder="Ej: Le encantan los dinosaurios y el fútbol. Se distrae con mucho texto, aprende mejor con imágenes. Le cuesta la suma con reserva y se frustra si se equivoca varias veces seguidas." />
        </Field>
        <Field label="Apoyos">
          <div className="grid gap-2 sm:grid-cols-2">
            {(Object.keys(SUPPORT_LABELS) as Support[]).map((s) => (
              <label key={s} className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${value.supports.includes(s) ? 'border-indigo-500 bg-indigo-50 text-indigo-800' : 'border-slate-200 bg-white'}`}>
                <input type="checkbox" className="accent-indigo-600" checked={value.supports.includes(s)} onChange={() => toggle(s)} />
                {SUPPORT_LABELS[s]}
              </label>
            ))}
          </div>
        </Field>
      </div>
    </div>
  )
}
