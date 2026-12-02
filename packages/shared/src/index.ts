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

export const ProgressInputSchema = z.object({
  studentId: z.string(),
  gameId: z.string(),
  score: z.number(),
  mistakes: z.number(),
  timeMs: z.number(),
});
export type ProgressInput = z.infer<typeof ProgressInputSchema>;
