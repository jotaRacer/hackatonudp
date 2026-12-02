import { z } from "zod";

export const SubjectSchema = z.enum(["LENGUAJE", "MATEMATICAS"]);
export type Subject = z.infer<typeof SubjectSchema>;

export const GameTypeSchema = z.enum(["quiz", "memory", "drag-drop", "order", "runner"]);
export type GameType = z.infer<typeof GameTypeSchema>;

/** Lo que el LLM decide sobre cada juego: tipo, mecánica y contenido. */
export const GameSpecSchema = z.object({
  type: GameTypeSchema,
  title: z.string(),
  instructions: z.string().describe("Una sola instrucción corta, para leer en voz alta"),
  durationSec: z.number().int().describe("Entre 120 y 300 segundos"),
  difficulty: z.enum(["facil", "media", "dificil"]),
  items: z
    .array(
      z.object({
        prompt: z.string(),
        answer: z.string(),
        options: z.array(z.string()).describe("Vacío si el tipo de juego no usa alternativas"),
      }),
    )
    .describe("Contenido del juego: preguntas, pares o pasos"),
});
export type GameSpec = z.infer<typeof GameSpecSchema>;

export const LessonSchema = z.object({
  concept: z.string(),
  explanationKid: z.string().describe("Explicación de 1-2 frases para un niño de 7 a 9 años"),
  game: GameSpecSchema,
});
export type Lesson = z.infer<typeof LessonSchema>;

export const ModuleSchema = z.object({
  title: z.string(),
  objective: z.string(),
  lessons: z.array(LessonSchema),
});
export type Module = z.infer<typeof ModuleSchema>;

export const RoadmapSchema = z.object({
  subject: SubjectSchema,
  summary: z.string(),
  modules: z.array(ModuleSchema),
});
export type Roadmap = z.infer<typeof RoadmapSchema>;

/** Contrato iframe -> app. Todo juego generado debe emitir estos mensajes. */
export const GameEventSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("game:ready") }),
  z.object({ type: z.literal("game:event"), name: z.enum(["correct", "wrong"]) }),
  z.object({
    type: z.literal("game:complete"),
    score: z.number(),
    mistakes: z.number(),
    timeMs: z.number(),
  }),
]);
export type GameEvent = z.infer<typeof GameEventSchema>;

export const SupportSchema = z.enum(["voz", "sesiones-cortas", "pocos-estimulos", "letra-grande"]);
export type Support = z.infer<typeof SupportSchema>;
export const SUPPORT_LABELS: Record<Support, string> = {
  voz: "Leer en voz alta",
  "sesiones-cortas": "Sesiones cortas (≈3 min)",
  "pocos-estimulos": "Menos estímulos visuales",
  "letra-grande": "Letra extra grande",
};

export const StudentInputSchema = z.object({
  name: z.string().trim().min(1).max(40),
  grade: z.number().int().min(1).max(4),
  avatar: z.string().max(8).optional(),
  characteristics: z.string().max(2000).default(""),
  supports: z.array(SupportSchema).default([]),
});
export type StudentInput = z.infer<typeof StudentInputSchema>;

/** Lo que la IA sabe del niño para personalizar la ruta y los juegos. */
export interface StudentProfile {
  name: string;
  grade: number;
  characteristics: string;
  supports: Support[];
  goal: string;
}

export const ProgressInputSchema = z.object({
  accessCode: z.string(),
  gameId: z.string(),
  score: z.number(),
  mistakes: z.number(),
  timeMs: z.number(),
});
export type ProgressInput = z.infer<typeof ProgressInputSchema>;
