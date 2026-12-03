import { Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { RoadmapSchema, SUPPORT_LABELS, type GameSpec, type Roadmap, type StudentProfile, type Subject } from '@hackaton/shared';
import { GAME_SYSTEM, ROADMAP_SYSTEM } from './prompts';
import { mockRoadmap } from './mock';
import { consumeAiCall } from './usage';

/** Sin key real (o placeholder) la app corre en modo demo. */
export const AI_ENABLED = /^sk-ant-[A-Za-z0-9_-]{20,}/.test(process.env.ANTHROPIC_API_KEY ?? '');

export type SourceDocument =
  | { kind: 'pdf'; base64: string }
  | { kind: 'text'; text: string };

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly client = AI_ENABLED ? new Anthropic() : null; // lee ANTHROPIC_API_KEY del entorno
  private readonly model = process.env.ANTHROPIC_MODEL ?? 'claude-opus-5-5';

  /** Documento del profesor -> roadmap estructurado (validado con Zod). */
  async generateRoadmap(doc: SourceDocument, subject: Subject, profile: StudentProfile): Promise<Roadmap> {
    if (!this.client) {
      this.logger.warn('Modo demo: sin ANTHROPIC_API_KEY, se usa una ruta de ejemplo');
      return mockRoadmap(subject, profile.name);
    }
    consumeAiCall();
    const source: Anthropic.ContentBlockParam =
      doc.kind === 'pdf'
        ? { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: doc.base64 } }
        : { type: 'text', text: `<material>\n${doc.text}\n</material>` };

    const response = await this.client.messages.parse({
      model: this.model,
      max_tokens: 16000,
      system: ROADMAP_SYSTEM,
      output_config: { effort: 'medium', format: zodOutputFormat(RoadmapSchema) },
      messages: [
        {
          role: 'user',
          content: [
            source,
            { type: 'text', text: `Asignatura: ${subject}.\n${describeProfile(profile)}\nGenera la ruta de aprendizaje para este alumno.` },
          ],
        },
      ],
    });

    if (response.stop_reason === 'refusal' || !response.parsed_output) {
      this.logger.error(`Roadmap no generado: stop_reason=${response.stop_reason}`);
      throw new InternalServerErrorException('No se pudo generar la ruta de aprendizaje');
    }
    return response.parsed_output;
  }

  /** GameSpec -> documento HTML autocontenido que cumple el contrato postMessage. */
  async generateGameHtml(spec: GameSpec, concept: string, profile: StudentProfile): Promise<string> {
    // En modo demo el juego queda como FALLBACK y el front usa la plantilla.
    if (!this.client) throw new Error('Modo demo: sin IA, se usa la plantilla');
    consumeAiCall(); // si se pasa del tope, el juego queda con la plantilla
    const stream = this.client.messages.stream({
      model: this.model,
      max_tokens: 64000,
      system: GAME_SYSTEM,
      output_config: { effort: 'medium' },
      messages: [
        {
          role: 'user',
          content: `${describeProfile(profile)}\nConcepto: ${concept}\nEspecificación del juego (JSON):\n${JSON.stringify(spec, null, 2)}`,
        },
      ],
    });
    const message = await stream.finalMessage();
    if (message.stop_reason !== 'end_turn') {
      throw new Error(`Juego incompleto: stop_reason=${message.stop_reason}`);
    }
    const html = message.content
      .flatMap((b) => (b.type === 'text' ? [b.text] : []))
      .join('')
      .replace(/^```html\s*/i, '')
      .replace(/```\s*$/, '')
      .trim();
    validateGameHtml(html);
    return html;
  }
}

/** Perfil del alumno en texto, para los prompts. */
function describeProfile(p: StudentProfile) {
  return [
    `<alumno>`,
    `Nombre: ${p.name} · ${p.grade}° básico`,
    p.characteristics && `Lo que cuenta su profesor: ${p.characteristics}`,
    p.supports.length > 0 && `Apoyos que necesita: ${p.supports.map((s) => SUPPORT_LABELS[s]).join(', ')}`,
    p.goal && `Objetivo de esta ruta: ${p.goal}`,
    `</alumno>`,
  ]
    .filter(Boolean)
    .join('\n');
}

/** Validación mínima del contrato antes de guardar el juego. */
export function validateGameHtml(html: string) {
  if (!/^<!doctype html>/i.test(html)) throw new Error('El juego no es un documento HTML');
  for (const evt of ['game:ready', 'game:complete']) {
    if (!html.includes(evt)) throw new Error(`El juego no emite ${evt}`);
  }
  if (/<script[^>]+src=/i.test(html)) throw new Error('El juego carga scripts externos');
}
