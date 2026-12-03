import { z } from "zod";

/**
 * Mecánica principal del juego:
 * - drag-drop: arrastrar objetos a un lugar (juntar, contar, clasificar, completar)
 * - order: ordenar piezas en secuencia (números, sílabas, palabras de una oración)
 * - memory: dar vuelta cartas y encontrar parejas
 * - runner: tocar/atrapar objetos correctos que aparecen en pantalla, sin apuro
 * - quiz: elegir entre alternativas (la más simple; usar solo si las otras no calzan)
 */
export const GameTypeSchema = z.enum(["quiz", "memory", "drag-drop", "order", "runner"]);
export type GameType = z.infer<typeof GameTypeSchema>;

/** Lo que el LLM decide sobre cada juego: tipo, mecánica y contenido. */
export const GameSpecSchema = z.object({
  type: GameTypeSchema,
  title: z.string(),
  instructions: z.string().describe("Una sola instrucción corta, para leer en voz alta"),
  scene: z
    .string()
    .optional()
    .describe("La escena y la interacción concreta: qué objetos aparecen, qué se arrastra/toca y hacia dónde, cómo se ve el acierto. 2-4 frases"),
  durationSec: z.number().int().describe("Entre 120 y 300 segundos"),
  difficulty: z.enum(["facil", "media", "dificil"]),
  items: z
    .array(
      z.object({
        prompt: z.string().describe("Lo que se le pide al niño en esta ronda"),
        answer: z.string().describe("La respuesta correcta, exactamente como aparece en options si hay options"),
        options: z.array(z.string()).describe("2-4 alternativas que incluyen answer; vacío si la mecánica no usa alternativas"),
      }),
    )
    .describe("Rondas del juego (3 a 6): preguntas, pares o pasos"),
});
export type GameSpec = z.infer<typeof GameSpecSchema>;
