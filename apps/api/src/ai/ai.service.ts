import { Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import {
  AdventureSchema,
  reviewAdventure,
  SUPPORT_LABELS,
  type Adventure,
  type Level,
  type StudentProfile,
  type Subject,
} from '@hackaton/shared';
import { ADVENTURE_SYSTEM, GAME_SYSTEM_TEMPLATE } from './prompts';
import { consumeAiCall } from './usage';

/** Sin key real (o placeholder) la app corre en modo demo. */
export const AI_ENABLED = /^sk-ant-[A-Za-z0-9_-]{20,}/.test(process.env.ANTHROPIC_API_KEY ?? '');

const GAMES_DIR = resolve(process.cwd(), 'games');
/** El juego escrito a mano sirve de ejemplo dentro del prompt de juegos. */
const GAME_SYSTEM = GAME_SYSTEM_TEMPLATE.replace('{{EJEMPLO}}', readFileSync(resolve(GAMES_DIR, 'junta-los-huevos.html'), 'utf8'));

/** Si un modelo rechaza la solicitud por sus filtros de seguridad, la API reintenta con otro modelo. */
const FALLBACK: Pick<Anthropic.Beta.MessageCreateParams, 'betas' | 'fallbacks'> = {
  betas: ['server-side-fallback-2026-07-01'],
  fallbacks: 'default',
};
/** Intentos por generación: el primero + correcciones con los problemas encontrados. */
const MAX_ATTEMPTS = 2;

export type SourceDocument = { kind: 'pdf'; base64: string } | { kind: 'text'; text: string };

/** Lo que el juego necesita saber de la aventura, además de su propio nivel. */
export interface GameContext {
  adventureTitle: string;
  companion: { name: string; emoji: string };
  stageTitle: string;
  concept: string;
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly client = AI_ENABLED ? new Anthropic() : null; // lee ANTHROPIC_API_KEY del entorno
  private readonly model = process.env.ANTHROPIC_MODEL ?? 'claude-opus-5-5';

  /** Documento del profesor + perfil del alumno → aventura (etapas, lecciones y juegos). */
  async generateAdventure(doc: SourceDocument, subject: Subject, profile: StudentProfile): Promise<Adventure> {
    if (!this.client) {
      this.logger.warn('Modo demo: sin ANTHROPIC_API_KEY, se usa la aventura de ejemplo');
      return AdventureSchema.parse(JSON.parse(readFileSync(resolve(GAMES_DIR, 'demo-adventure.json'), 'utf8')));
    }
    const source: Anthropic.Beta.BetaContentBlockParam =
      doc.kind === 'pdf'
        ? { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: doc.base64 } }
        : { type: 'text', text: `<material>\n${doc.text}\n</material>` };

    const messages: Anthropic.Beta.BetaMessageParam[] = [
      {
        role: 'user',
        content: [
          source,
          { type: 'text', text: `Asignatura: ${subject}\n\n${describeProfile(profile)}\n\nCrea la aventura de aprendizaje para este alumno.` },
        ],
      },
    ];

    for (let attempt = 1; ; attempt++) {
      consumeAiCall();
      const message = await this.client.beta.messages
        .stream({
          ...FALLBACK,
          model: this.model,
          max_tokens: 64000,
          system: [{ type: 'text', text: ADVENTURE_SYSTEM, cache_control: { type: 'ephemeral' } }],
          output_config: { effort: 'medium', format: betaZodOutputFormat(AdventureSchema) },
          messages,
        })
        .finalMessage();
      this.logUsage('aventura', message);
      if (message.stop_reason === 'refusal') throw new InternalServerErrorException('La IA no pudo procesar este documento');
      if (message.stop_reason === 'max_tokens') throw new InternalServerErrorException('La aventura salió demasiado larga');

      const text = textOf(message);
      const parsed = AdventureSchema.safeParse(safeJson(text));
      const issues = parsed.success ? reviewAdventure(parsed.data) : [`El JSON no cumple el esquema: ${parsed.error.message}`];
      if (parsed.success && issues.length === 0) return parsed.data;

      this.logger.warn(`Aventura con ${issues.length} problema(s) (intento ${attempt}): ${issues.join(' | ')}`);
      if (attempt >= MAX_ATTEMPTS) {
        // Si solo quedan detalles menores, se corrigen solos; si la estructura está mal, se rechaza.
        if (parsed.success) return autoFix(parsed.data);
        throw new InternalServerErrorException('La IA no generó una aventura válida. Intenta de nuevo.');
      }
      messages.push(
        { role: 'assistant', content: message.content as Anthropic.Beta.BetaContentBlockParam[] },
        { role: 'user', content: `Revisé la aventura y encontré estos problemas:\n${issues.map((i) => `- ${i}`).join('\n')}\n\nEntrega la aventura completa corregida.` },
      );
    }
  }

  /** Un nivel de juego → documento HTML autocontenido que cumple el contrato postMessage. */
  async generateGameHtml(level: Extract<Level, { kind: 'practice' | 'boss' }>, ctx: GameContext, profile: StudentProfile): Promise<string> {
    // En modo demo el juego queda como FALLBACK y el front usa la plantilla.
    if (!this.client) throw new Error('Modo demo: sin IA, se usa la plantilla');
    const messages: Anthropic.Beta.BetaMessageParam[] = [
      {
        role: 'user',
        content: [
          describeProfile(profile),
          `<aventura>\nTítulo: ${ctx.adventureTitle}\nCompañero: ${ctx.companion.emoji} ${ctx.companion.name}\nEtapa: ${ctx.stageTitle}\nConcepto: ${ctx.concept}\n</aventura>`,
          `<nivel>\n${JSON.stringify(level, null, 2)}\n</nivel>`,
          'Programa este juego.',
        ].join('\n\n'),
      },
    ];

    for (let attempt = 1; ; attempt++) {
      consumeAiCall(); // si se pasa del tope diario, lanza y el juego queda con la plantilla
      const message = await this.client.beta.messages
        .stream({
          ...FALLBACK,
          model: this.model,
          max_tokens: 64000,
          system: [{ type: 'text', text: GAME_SYSTEM, cache_control: { type: 'ephemeral' } }],
          output_config: { effort: 'medium' },
          messages,
        })
        .finalMessage();
      this.logUsage(`juego "${level.title}"`, message);
      if (message.stop_reason === 'refusal') throw new Error('La IA rechazó generar este juego');

      const html = textOf(message).replace(/^```html\s*/i, '').replace(/```\s*$/, '').trim();
      const problem = message.stop_reason === 'max_tokens' ? 'El juego quedó cortado.' : checkGameHtml(html);
      if (!problem) return html;
      if (attempt >= MAX_ATTEMPTS) throw new Error(problem);
      messages.push(
        { role: 'assistant', content: message.content as Anthropic.Beta.BetaContentBlockParam[] },
        { role: 'user', content: `El juego no pasó la revisión: ${problem}\nEntrega el documento HTML completo corregido.` },
      );
    }
  }

  private logUsage(what: string, m: Anthropic.Beta.BetaMessage) {
    const u = m.usage;
    this.logger.log(`${what}: modelo=${m.model} entrada=${u.input_tokens} caché=${u.cache_read_input_tokens ?? 0} salida=${u.output_tokens}`);
  }
}

/** Perfil del alumno en texto, para los prompts. */
export function describeProfile(p: StudentProfile) {
  return [
    `<alumno>`,
    `Nombre: ${p.name}`,
    `Curso: ${p.grade}° básico`,
    p.characteristics && `Lo que cuenta su profesor: ${p.characteristics}`,
    `Apoyos: ${p.supports.length ? p.supports.map((s) => `${s} (${SUPPORT_LABELS[s]})`).join(', ') : 'ninguno indicado'}`,
    p.goal && `Objetivo del profesor: ${p.goal}`,
    `</alumno>`,
  ]
    .filter(Boolean)
    .join('\n');
}

/** Revisión del HTML antes de guardarlo: mismas reglas que el laboratorio de juegos. Devuelve el problema o null. */
export function checkGameHtml(html: string): string | null {
  if (!/^<!doctype html>/i.test(html)) return 'No empieza con <!DOCTYPE html>.';
  if (!/<\/html>\s*$/i.test(html)) return 'No termina con </html> (puede estar incompleto).';
  if (!html.includes('game:ready')) return 'No envía game:ready.';
  if (!/game:complete[\s\S]{0,300}score/.test(html)) return 'No envía game:complete con score.';
  if (/<script[^>]+src=/i.test(html)) return 'Carga scripts externos.';
  if (/<link[^>]+href=["']?https?:/i.test(html) || /url\(\s*["']?https?:/i.test(html)) return 'Carga estilos o recursos externos.';
  if (/\bfetch\s*\(|XMLHttpRequest|WebSocket|localStorage|document\.cookie/.test(html)) return 'Usa red o almacenamiento, que están bloqueados.';
  if (Buffer.byteLength(html) > 200 * 1024) return 'Pesa más de 200 KB.';
  return null;
}

function textOf(m: Anthropic.Beta.BetaMessage) {
  return m.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('');
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/** Correcciones seguras de último recurso: agrega la respuesta a sus alternativas si falta. */
function autoFix(adv: Adventure): Adventure {
  for (const stage of adv.stages) {
    for (const level of stage.levels) {
      if (level.kind === 'lesson') {
        if (!level.check.options.includes(level.check.answer)) level.check.options.push(level.check.answer);
      } else {
        for (const it of level.game.items) {
          if (it.options.length && !it.options.includes(it.answer)) it.options.push(it.answer);
        }
      }
    }
  }
  return adv;
}
