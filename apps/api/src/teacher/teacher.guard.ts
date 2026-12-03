import { CanActivate, ExecutionContext, HttpException, HttpStatus, Injectable, UnauthorizedException } from '@nestjs/common';
import { timingSafeEqual } from 'crypto';
import type { Request } from 'express';

const MAX_FAILS = 5;
const WINDOW_MS = 10 * 60 * 1000;
const fails = new Map<string, { count: number; since: number }>();

/** Compara el PIN en tiempo constante y bloquea la IP tras 5 intentos fallidos en 10 min. */
export function checkPin(req: Request, pin: unknown) {
  const expected = process.env.TEACHER_PIN;
  if (!expected) throw new UnauthorizedException('Falta configurar TEACHER_PIN en el servidor');

  const ip = req.ip ?? 'unknown';
  const now = Date.now();
  const entry = fails.get(ip);
  if (entry && now - entry.since > WINDOW_MS) fails.delete(ip);
  if ((fails.get(ip)?.count ?? 0) >= MAX_FAILS) {
    throw new HttpException('Demasiados intentos. Espera 10 minutos.', HttpStatus.TOO_MANY_REQUESTS);
  }

  const given = Buffer.from(typeof pin === 'string' ? pin : '');
  const want = Buffer.from(expected);
  if (given.length !== want.length || !timingSafeEqual(given, want)) {
    const e = fails.get(ip) ?? { count: 0, since: now };
    fails.set(ip, { ...e, count: e.count + 1 });
    throw new UnauthorizedException('PIN incorrecto');
  }
  fails.delete(ip);
}

/** Protege los endpoints del profesor: requiere el header x-teacher-pin. */
@Injectable()
export class TeacherGuard implements CanActivate {
  canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest<Request>();
    checkPin(req, req.headers['x-teacher-pin']);
    return true;
  }
}
