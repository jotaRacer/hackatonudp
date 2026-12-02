import { useRef, useState } from 'react'
import type { Subject } from '@hackaton/shared'
import { SUBJECTS } from '../lib/labels'
import { Field, inputCls } from '../ui'

export interface Material { subject: Subject | null; goal: string; file: File | null }

export function MaterialStep({ value, onChange, taken = [] }: { value: Material; onChange: (m: Material) => void; taken?: Subject[] }) {
  const set = (patch: Partial<Material>) => onChange({ ...value, ...patch })
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)

  return (
    <div className="space-y-6">
      <Field label="Materia">
        <div className="grid gap-3 sm:grid-cols-2">
          {(Object.keys(SUBJECTS) as Subject[]).map((s) => {
            const disabled = taken.includes(s)
            return (
              <button type="button" key={s} disabled={disabled} onClick={() => set({ subject: s })}
                className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition disabled:cursor-not-allowed disabled:opacity-40 ${value.subject === s ? 'border-indigo-500 bg-indigo-50 ring-4 ring-indigo-100' : 'border-slate-200 bg-white hover:bg-slate-50'}`}>
                <span className="text-3xl">{SUBJECTS[s].icon}</span>
                <span>
                  <span className="block font-extrabold">{SUBJECTS[s].label}</span>
                  <span className="text-xs text-slate-500">{disabled ? 'Ya tiene una ruta' : s === 'MATEMATICAS' ? 'Números, operaciones, geometría…' : 'Lectura, sílabas, vocabulario…'}</span>
                </span>
              </button>
            )
          })}
        </div>
      </Field>

      <Field label="Contenido a enseñar" hint="PDF, DOCX o TXT: guía, planificación, texto escolar… (máx. 20 MB)">
        <div
          onClick={() => input.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setOver(true) }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files[0]; if (f) set({ file: f }) }}
          className={`grid cursor-pointer place-items-center gap-2 rounded-2xl border-2 border-dashed p-8 text-center transition ${over ? 'border-indigo-500 bg-indigo-50' : 'border-slate-300 bg-white hover:bg-slate-50'}`}>
          <input ref={input} type="file" hidden accept=".pdf,.docx,.txt,.md" onChange={(e) => e.target.files?.[0] && set({ file: e.target.files[0] })} />
          {value.file ? (
            <>
              <span className="text-4xl">📄</span>
              <span className="font-bold">{value.file.name}</span>
              <span className="text-xs text-slate-500">{(value.file.size / 1024).toFixed(0)} KB · clic para cambiar</span>
            </>
          ) : (
            <>
              <span className="text-4xl">⬆️</span>
              <span className="font-bold">Arrastra el archivo aquí o haz clic</span>
            </>
          )}
        </div>
      </Field>

      <Field label="Objetivo para este alumno (opcional)" hint="Qué quieres reforzar específicamente con él.">
        <input className={inputCls} value={value.goal} onChange={(e) => set({ goal: e.target.value })}
          placeholder="Ej: reforzar la suma con reserva" />
      </Field>
    </div>
  )
}
