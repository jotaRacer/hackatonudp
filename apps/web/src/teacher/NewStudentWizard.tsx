import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { StudentInput } from '@hackaton/shared'
import { api } from '../lib/api'
import { Button, Card, Spinner } from '../ui'
import { TeacherLayout } from './TeacherLayout'
import { Stepper } from './Stepper'
import { StudentForm, emptyStudent } from './StudentForm'
import { MaterialStep, type Material } from './MaterialStep'

/**
 * Pasos 1 y 2 del asistente. Con :id (alumno existente) parte en el paso 2 para agregar una materia.
 * Los pasos 3 y 4 viven en PlanFlow (/profesor/rutas/:planId) para que sobrevivan a un refresh.
 */
export default function NewStudentWizard() {
  const { id: existingId } = useParams()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const existing = useQuery({ queryKey: ['student', existingId], queryFn: () => api.getStudent(existingId!), enabled: !!existingId })

  const [step, setStep] = useState<1 | 2>(existingId ? 2 : 1)
  const [student, setStudent] = useState<StudentInput>(emptyStudent)
  const [createdId, setCreatedId] = useState<string | null>(existingId ?? null)
  const [material, setMaterial] = useState<Material>({ subject: null, goal: '', file: null })

  const create = useMutation({
    mutationFn: async () => {
      // Si el plan falla, el alumno ya creado se reutiliza al reintentar.
      let id = createdId
      if (!id) {
        id = (await api.createStudent(student)).id
        setCreatedId(id)
      }
      return api.createPlan(id, material.subject!, material.goal, material.file!)
    },
    onSuccess: (plan) => {
      qc.invalidateQueries({ queryKey: ['students'] })
      navigate(`/profesor/rutas/${plan.id}`)
    },
  })

  const name = existing.data?.name ?? student.name
  return (
    <TeacherLayout
      back={existingId ? { to: `/profesor/alumnos/${existingId}`, label: name } : { to: '/profesor', label: 'Mis alumnos' }}
      title={existingId ? `Nueva materia para ${name}` : 'Nuevo alumno'}
    >
      <Stepper current={step} />
      <Card className="p-6 sm:p-8">
        {step === 1 ? (
          <form onSubmit={(e) => { e.preventDefault(); setStep(2) }} className="space-y-8">
            <StudentForm value={student} onChange={setStudent} />
            <div className="flex justify-end">
              <Button type="submit" disabled={!student.name.trim()}>Siguiente: material →</Button>
            </div>
          </form>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); create.mutate() }} className="space-y-8">
            <MaterialStep value={material} onChange={setMaterial} taken={existing.data?.plans.map((p) => p.subject)} />
            {create.isPending && (
              <div className="flex items-center gap-3 rounded-xl bg-indigo-50 p-4 text-indigo-800">
                <Spinner />
                <span className="font-semibold">Leyendo el material y diseñando la ruta de {name}… puede tardar un minuto.</span>
              </div>
            )}
            {create.error && <p className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{create.error.message}</p>}
            <div className="flex justify-between">
              {!existingId ? <Button type="button" variant="ghost" onClick={() => setStep(1)} disabled={create.isPending}>← Volver</Button> : <span />}
              <Button type="submit" disabled={!material.subject || !material.file || create.isPending}>
                {create.isPending ? <Spinner /> : '✨'} Crear ruta de aprendizaje
              </Button>
            </div>
          </form>
        )}
      </Card>
    </TeacherLayout>
  )
}
