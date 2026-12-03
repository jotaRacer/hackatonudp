import type { Adventure } from "./adventure";
import type { GameSpec } from "./game";

/**
 * Revisión automática del contenido que entrega el LLM (lo que Zod no puede comprobar).
 * Devuelve problemas legibles; el backend se los devuelve al modelo para que corrija.
 */
export function reviewAdventure(adv: Adventure): string[] {
  const issues: string[] = [];
  if (adv.stages.length < 2 || adv.stages.length > 4) issues.push(`La aventura debe tener entre 2 y 4 etapas (tiene ${adv.stages.length}).`);
  if ([...adv.companion.emoji].length > 3) issues.push("companion.emoji debe ser un solo emoji.");

  adv.stages.forEach((stage, s) => {
    const where = `Etapa ${s + 1} ("${stage.title}")`;
    const kinds = stage.levels.map((l) => l.kind);
    if (kinds[0] !== "lesson") issues.push(`${where}: el primer nivel debe ser "lesson".`);
    if (kinds[kinds.length - 1] !== "boss") issues.push(`${where}: el último nivel debe ser "boss".`);
    const practice = kinds.filter((k) => k === "practice").length;
    if (practice < 1 || practice > 3) issues.push(`${where}: debe tener entre 1 y 3 niveles "practice" (tiene ${practice}).`);
    if (kinds.filter((k) => k === "lesson").length !== 1) issues.push(`${where}: debe tener exactamente un nivel "lesson".`);
    if (kinds.filter((k) => k === "boss").length !== 1) issues.push(`${where}: debe tener exactamente un nivel "boss".`);

    stage.levels.forEach((level, l) => {
      const at = `${where}, nivel ${l + 1} ("${level.title}")`;
      if (level.kind === "lesson") {
        if (level.slides.length < 2 || level.slides.length > 6) issues.push(`${at}: debe tener entre 3 y 5 diapositivas.`);
        if (!level.check.options.includes(level.check.answer)) issues.push(`${at}: la respuesta de la pregunta de comprobación no está entre sus alternativas.`);
        issues.push(...mathIssues(level.check.question, level.check.answer, `${at}, pregunta de comprobación`));
      } else {
        issues.push(...reviewGame(level.game, at));
      }
    });
  });
  return issues;
}

function reviewGame(game: GameSpec, at: string): string[] {
  const issues: string[] = [];
  if (game.items.length < 2 || game.items.length > 8) issues.push(`${at}: el juego debe tener entre 3 y 6 rondas (tiene ${game.items.length}).`);
  game.items.forEach((it, i) => {
    if (it.options.length > 0 && !it.options.includes(it.answer)) {
      issues.push(`${at}, ronda ${i + 1}: la respuesta "${it.answer}" no está entre las alternativas.`);
    }
    if (new Set(it.options).size !== it.options.length) issues.push(`${at}, ronda ${i + 1}: hay alternativas repetidas.`);
    issues.push(...mathIssues(it.prompt, it.answer, `${at}, ronda ${i + 1}`));
  });
  return issues;
}

/** Si la pregunta es una operación simple ("7 + 5 = ?", "¿Cuánto es 12 - 4?"), verifica la respuesta. */
function mathIssues(prompt: string, answer: string, at: string): string[] {
  const m = prompt.replace(/[×x]/g, "*").replace(/÷/g, "/").match(/(\d+)\s*([+\-*/])\s*(\d+)(?:\s*([+\-])\s*(\d+))?\s*(?:=|\?|$)/);
  const given = answer.trim().match(/^-?\d+$/) ? Number(answer) : null;
  if (!m || given === null) return [];
  const [a, op, b, op2, c] = [Number(m[1]), m[2], Number(m[3]), m[4], m[5] ? Number(m[5]) : 0];
  let value = op === "+" ? a + b : op === "-" ? a - b : op === "*" ? a * b : b !== 0 ? a / b : NaN;
  if (op2) value = op2 === "+" ? value + c : value - c;
  return Number.isFinite(value) && value !== given ? [`${at}: "${prompt}" da ${value}, pero la respuesta dice ${given}.`] : [];
}
