import type { GameSpec, ProgressInput, Roadmap, Subject } from '@hackaton/shared'

export type CourseStatus = 'DRAFT' | 'REVIEW' | 'GENERATING' | 'PUBLISHED' | 'FAILED'
export type GameStatus = 'PENDING' | 'READY' | 'FALLBACK' | 'FAILED'

export interface CourseSummary { id: string; title: string; subject: Subject; status: CourseStatus; joinCode: string; createdAt: string }
export interface GameSummary { id: string; moduleIndex: number; lessonIndex: number; status: GameStatus; error?: string | null }
export interface Course extends CourseSummary { teacherName: string; documentName: string | null; roadmap: Roadmap | null; games: GameSummary[] }
export interface StudentCourse { id: string; title: string; subject: Subject; roadmap: Roadmap; games: GameSummary[] }
export interface Game extends GameSummary { courseId: string; spec: GameSpec; html: string | null }
export interface Student { id: string; name: string; courseId: string }
export interface Progress { id: string; gameId: string; score: number; mistakes: number; timeMs: number; completedAt: string }

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api${path}`, {
    ...init,
    headers: init?.body instanceof FormData ? init.headers : { 'Content-Type': 'application/json', ...init?.headers },
  })
  if (!res.ok) throw new Error((await res.json().catch(() => null))?.message ?? `Error ${res.status}`)
  return res.json()
}

export const api = {
  listCourses: () => request<CourseSummary[]>('/courses'),
  createCourse: (body: { title: string; subject: Subject; teacherName: string }) =>
    request<Course>('/courses', { method: 'POST', body: JSON.stringify(body) }),
  getCourse: (id: string) => request<Course>(`/courses/${id}`),
  uploadDocument: (id: string, file: File) => {
    const form = new FormData()
    form.append('file', file)
    return request<Course>(`/courses/${id}/document`, { method: 'POST', body: form })
  },
  updateRoadmap: (id: string, roadmap: Roadmap) =>
    request<Course>(`/courses/${id}/roadmap`, { method: 'PUT', body: JSON.stringify(roadmap) }),
  publish: (id: string) => request<Course>(`/courses/${id}/publish`, { method: 'POST' }),
  courseProgress: (id: string) => request<(Student & { progress: Progress[] })[]>(`/courses/${id}/progress`),

  join: (code: string) => request<StudentCourse>(`/join/${code}`),
  createStudent: (body: { name: string; courseId: string }) =>
    request<Student>('/students', { method: 'POST', body: JSON.stringify(body) }),
  studentProgress: (id: string) => request<Progress[]>(`/students/${id}/progress`),
  getGame: (id: string) => request<Game>(`/games/${id}`),
  saveProgress: (body: ProgressInput) => request<Progress>('/progress', { method: 'POST', body: JSON.stringify(body) }),
}

/** Sesión del alumno: solo comodidad local, la fuente de verdad está en la BD. */
const KEY = 'aj.student'
export const session = {
  get(): { student: Student; joinCode: string } | null {
    try { return JSON.parse(localStorage.getItem(KEY) ?? 'null') } catch { return null }
  },
  set(value: { student: Student; joinCode: string }) {
    try { localStorage.setItem(KEY, JSON.stringify(value)) } catch { /* modo privado */ }
  },
  clear() {
    try { localStorage.removeItem(KEY) } catch { /* modo privado */ }
  },
}
