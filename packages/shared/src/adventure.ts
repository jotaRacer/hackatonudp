import { z } from "zod";
import { GameSpecSchema } from "./game";

/**
 * Formato "aventura": lo que el LLM debe entregar y lo que el front del alumno sabe dibujar.
 * Aventura → Etapas (mundos con su bioma y capítulo de la historia) → Niveles.
 * Cada etapa: 1 nivel "lesson" (explicación narrada) → niveles "practice" (juegos) → 1 "boss" (desafío final).
 * Los niveles se identifican por posición (etapa, nivel): el LLM no inventa ids.
 */

export const BiomeSchema = z.enum(["pradera", "bosque", "playa", "montana", "volcan", "cielo", "espacio", "castillo"]);
export type Biome = z.infer<typeof BiomeSchema>;

export const LessonSlideSchema = z.object({
  title: z.string().describe("Título corto, máx. 5 palabras"),
  text: z.string().describe("1-2 frases simples dichas por el compañero de aventura"),
  visual: z.string().describe("La idea con emojis, números y signos. Ej: '🥚🥚 + 🥚 = 🥚🥚🥚'"),
});
export type LessonSlide = z.infer<typeof LessonSlideSchema>;

export const CheckSchema = z.object({
  question: z.string(),
  options: z.array(z.string()).describe("3 alternativas, una correcta"),
  answer: z.string(),
  explanation: z.string().describe("Por qué es correcta, en 1 frase amable"),
});
export type Check = z.infer<typeof CheckSchema>;

export const LevelSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("lesson"),
    title: z.string(),
    story: z.string().describe("1-2 frases que conectan la historia con lo que se va a aprender"),
    slides: z.array(LessonSlideSchema).describe("3 a 5 diapositivas"),
    check: CheckSchema,
  }),
  z.object({
    kind: z.literal("practice"),
    title: z.string(),
    story: z.string().describe("Por qué el héroe necesita superar este juego"),
    game: GameSpecSchema,
  }),
  z.object({
    kind: z.literal("boss"),
    title: z.string(),
    story: z.string().describe("El desafío final de la etapa"),
    game: GameSpecSchema,
  }),
]);
export type Level = z.infer<typeof LevelSchema>;
export type LevelKind = Level["kind"];

export const StageSchema = z.object({
  title: z.string().describe("Lugar del mundo, ej: 'Valle de los Huevos'"),
  biome: BiomeSchema,
  concept: z.string().describe("Qué se aprende en esta etapa, en palabras del profesor"),
  intro: z.string().describe("Capítulo de la historia al llegar a la etapa (2-3 frases)"),
  outro: z.string().describe("Cierre del capítulo al completar la etapa (1-2 frases)"),
  reward: z.object({ emoji: z.string(), name: z.string() }),
  levels: z.array(LevelSchema),
});
export type Stage = z.infer<typeof StageSchema>;

export const AdventureSchema = z.object({
  title: z.string(),
  companion: z.object({
    name: z.string(),
    emoji: z.string().describe("Un solo emoji"),
  }).describe("Personaje que acompaña y explica, según los intereses del alumno"),
  intro: z.string().describe("Inicio de la historia: problema que el alumno ayudará a resolver"),
  ending: z.string().describe("Final feliz al completar todas las etapas"),
  stages: z.array(StageSchema),
});
export type Adventure = z.infer<typeof AdventureSchema>;
