import { Injectable, Logger } from '@nestjs/common';
import { readFile } from 'fs/promises';
import { resolve } from 'path';
import { AdventureSchema } from '@hackaton/shared';
import { PrismaService } from '../prisma/prisma.service';

export const DEMO_CODE = 'DINO23';
const DIR = resolve(process.cwd(), 'games');

/**
 * Qué niveles del demo tienen un juego HTML "generado". Simula la salida del LLM:
 * el HTML se guarda en Game.html (BD) y el alumno lo recibe por /access/:code/games/:id.
 * Clave "etapa-nivel" → archivo en apps/api/games/.
 */
const GENERATED_GAMES: Record<string, string> = { '0-1': 'junta-los-huevos' };

@Injectable()
export class DemoService {
  private readonly logger = new Logger(DemoService.name);

  constructor(private readonly prisma: PrismaService) {}

  /** Crea o reinicia el alumno demo: aventura + niveles + juegos en la BD, progreso en cero. */
  async reset() {
    const adventure = AdventureSchema.parse(JSON.parse(await readFile(resolve(DIR, 'demo-adventure.json'), 'utf8')));

    const student = await this.prisma.student.upsert({
      where: { accessCode: DEMO_CODE },
      update: {},
      create: {
        accessCode: DEMO_CODE,
        name: 'Tomás',
        grade: 3,
        avatar: '🧒',
        characteristics: 'Alumno de demostración. Le encantan los dinosaurios.',
        supports: ['voz', 'sesiones-cortas'],
      },
    });
    await this.prisma.plan.deleteMany({ where: { studentId: student.id } }); // borra juegos y progreso en cascada

    const plan = await this.prisma.plan.create({
      data: {
        studentId: student.id,
        subject: 'MATEMATICAS',
        goal: 'Sumas hasta 20 y suma con reserva',
        documentName: 'demo-adventure.json',
        adventure,
        status: 'PUBLISHED',
      },
    });

    const rows = [];
    for (const [s, stage] of adventure.stages.entries()) {
      for (const [l, level] of stage.levels.entries()) {
        const file = GENERATED_GAMES[`${s}-${l}`];
        const html = file ? await readFile(resolve(DIR, `${file}.html`), 'utf8') : null;
        rows.push({
          planId: plan.id,
          moduleIndex: s,
          lessonIndex: l,
          kind: level.kind,
          spec: level.kind === 'lesson' ? { slides: level.slides.length } : level.game,
          html,
          // lesson: se dibuja en el front · con html: juego "generado" · sin html: plantilla de respaldo
          status: level.kind === 'lesson' || html ? ('READY' as const) : ('FALLBACK' as const),
        });
      }
    }
    await this.prisma.game.createMany({ data: rows });
    this.logger.log(`Demo reiniciado: alumno ${student.name} (${DEMO_CODE}), ${adventure.stages.length} etapas`);
    return { accessCode: DEMO_CODE };
  }
}
