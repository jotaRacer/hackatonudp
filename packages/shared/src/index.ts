import { z } from "zod";

export const SubjectSchema = z.enum(["LENGUAJE", "MATEMATICAS"]);
export type Subject = z.infer<typeof SubjectSchema>;

export * from "./game";
import { GameSpecSchema } from "./game";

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
export * from "./adventure";
export * from "./review";
