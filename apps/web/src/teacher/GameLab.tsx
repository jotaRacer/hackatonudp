import { useCallback, useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import type { GameEvent } from '@hackaton/shared'
import { api } from '../lib/api'
import { GamePlayer } from '../game-runtime/GamePlayer'
import { Button, Card } from '../ui'
import { TeacherLayout } from './TeacherLayout'

interface Check { label: string; ok: boolean }

/** Revisión estática del HTML antes de jugarlo: lo mismo que validará el backend con lo que entregue el LLM. */
function staticChecks(html: string): Check[] {
  const kb = new Blob([html]).size / 1024
  return [
    { label: 'Es un documento HTML (<!DOCTYPE html>)', ok: /^\s*(<!--[\s\S]*?-->\s*)?<!doctype html>/i.test(html) },
    { label: 'Emite game:ready', ok: html.includes('game:ready') },
    { label: 'Emite game:complete con score, mistakes y timeMs', ok: /game:complete[\s\S]{0,200}score[\s\S]{0,100}mistakes[\s\S]{0,100}timeMs/.test(html) },
    { label: 'Sin scripts externos', ok: !/<script[^>]+src=/i.test(html) },
    { label: 'Sin estilos ni fuentes externas', ok: !/<link[^>]+href=["']https?:/i.test(html) && !/@import\s+url\(["']?https?:/i.test(html) },
    { label: 'Sin llamadas de red (fetch / XMLHttpRequest)', ok: !/\bfetch\s*\(|XMLHttpRequest|WebSocket/.test(html) },
    { label: `Tamaño razonable (${kb.toFixed(0)} KB, máx. 200 KB)`, ok: kb <= 200 },
  ]
}

/**
 * Laboratorio de juegos: carga cualquier HTML (de la biblioteca, un archivo o pegado)
 * y lo ejecuta exactamente como lo verá el alumno, mostrando los mensajes que envía.
 */
export default function GameLab() {
  const library = useQuery({ queryKey: ['library'], queryFn: api.gameLibrary })
  const [html, setHtml] = useState('')
  const [draft, setDraft] = useState('')
  const [runId, setRunId] = useState(0)
  const [log, setLog] = useState<{ t: number; e: GameEvent }[]>([])
  const t0 = useRef(Date.now())
  const file = useRef<HTMLInputElement>(null)

  const run = (h: string) => { setHtml(h); setDraft(h); setLog([]); t0.current = Date.now(); setRunId((n) => n + 1) }
  const onEvent = useCallback((e: GameEvent) => setLog((l) => [...l, { t: Date.now() - t0.current, e }]), [])
  const onComplete = useCallback(() => {}, [])
  const checks = useMemo(() => (html ? staticChecks(html) : []), [html])
  const seen = (type: GameEvent['type']) => log.some((x) => x.e.type === type)

  return (
    <TeacherLayout title="🧪 Laboratorio de juegos" back={{ to: '/profesor', label: 'Mis alumnos' }}>
      <p className="-mt-3 text-slate-500">Prueba un juego HTML tal como lo verá el alumno. Así revisaremos lo que genere la IA antes de dárselo a un niño.</p>
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-2">
          <Card className="space-y-3 p-5">
            <p className="font-extrabold">1. Elige un juego</p>
            <div className="flex flex-wrap gap-2">
              {library.data?.map((g) => (
                <Button key={g.slug} variant="secondary" className="text-sm"
                  onClick={() => api.libraryGame(g.slug).then((r) => run(r.html))}>📄 {g.slug}</Button>
              ))}
              <Button variant="secondary" className="text-sm" onClick={() => file.current?.click()}>⬆️ Subir .html</Button>
              <input ref={file} type="file" accept=".html,text/html" hidden
                onChange={(e) => e.target.files?.[0]?.text().then(run)} />
            </div>
            <textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={8} spellCheck={false}
              placeholder="…o pega aquí el HTML que generó la IA"
              className="w-full rounded-xl border border-slate-300 p-3 font-mono text-xs outline-none focus:border-indigo-500" />
            <Button onClick={() => run(draft)} disabled={!draft.trim()} className="w-full">▶ Ejecutar</Button>
          </Card>

          {html && (
            <Card className="space-y-2 p-5">
              <p className="font-extrabold">2. Revisión del código</p>
              {checks.map((c) => <p key={c.label} className="text-sm">{c.ok ? '✅' : '❌'} {c.label}</p>)}
            </Card>
          )}

          {html && (
            <Card className="space-y-2 p-5">
              <p className="font-extrabold">3. Mensajes del juego</p>
              <p className="text-sm">{seen('game:ready') ? '✅' : '⏳'} game:ready · {seen('game:complete') ? '✅' : '⏳'} game:complete</p>
              <div className="max-h-56 space-y-1 overflow-auto rounded-xl bg-slate-900 p-3 font-mono text-xs text-emerald-300">
                {log.length === 0 && <p className="text-slate-500">Esperando mensajes…</p>}
                {log.map((x, i) => <p key={i}><span className="text-slate-500">{(x.t / 1000).toFixed(1)}s</span> {JSON.stringify(x.e)}</p>)}
              </div>
            </Card>
          )}
        </div>

        <div className="lg:col-span-3">
          <div className="h-[720px] rounded-3xl bg-sky-100 p-3">
            {html
              ? <GamePlayer key={runId} html={html} onEvent={onEvent} onComplete={onComplete} />
              : <div className="grid h-full place-items-center text-slate-400">El juego aparecerá aquí</div>}
          </div>
        </div>
      </div>
    </TeacherLayout>
  )
}
