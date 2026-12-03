import { HttpException, HttpStatus } from '@nestjs/common';

/**
 * Tope diario de llamadas a la IA (en memoria; se reinicia al cambiar el día o al reiniciar el server).
 * Una ruta completa usa ~1 llamada de roadmap + 1 por juego (≈5-8 en total).
 */
const LIMIT = Number(process.env.AI_DAILY_LIMIT ?? 120);
let day = '';
let used = 0;

export class DailyLimitError extends HttpException {
  constructor() {
    super('Se alcanzó el límite diario de uso de la IA. Vuelve a intentarlo mañana.', HttpStatus.TOO_MANY_REQUESTS);
  }
}

export function consumeAiCall() {
  const today = new Date().toISOString().slice(0, 10);
  if (today !== day) { day = today; used = 0; }
  if (used >= LIMIT) throw new DailyLimitError();
  used++;
}

export function aiUsage() {
  const today = new Date().toISOString().slice(0, 10);
  return { used: today === day ? used : 0, limit: LIMIT };
}
