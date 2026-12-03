import { z } from "zod";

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
