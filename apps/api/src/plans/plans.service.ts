import { BadRequestException, ConflictException, Injectable, Logger, NotFoundException, type OnApplicationBootstrap } from '@nestjs/common';
import mammoth from 'mammoth';
import { AdventureSchema, type Adventure, type StudentProfile, type Subject, type Support } from '@hackaton/shared';
import type { Plan, Student } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AiService, type SourceDocument } from '../ai/ai.service';

const GAME_CONCURRENCY = 3;
/** Cuántos juegos genera la IA por aventura (el resto usa la plantilla). Bajo mientras estamos en pruebas. */
const MAX_AI_GAMES = Number(process.env.AI_MAX_GAMES ?? 3);

@Injectable()
export class PlansService implements OnApplicationBootstrap {
  private readonly logger = new Logger(PlansService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly ai: AiService,
  ) {}

  /** Si el servidor se reinició a mitad de una generación, esas rutas quedan publicadas con la plantilla. */
  async onApplicationBootstrap() {
    const stuck = await this.prisma.plan.findMany({ where: { status: 'GENERATING' }, select: { id: true } });
    if (!stuck.length) return;
    const ids = stuck.map((p) => p.id);
    await this.prisma.game.updateMany({
      where: { planId: { in: ids }, status: 'PENDING' },
      data: { status: 'FALLBACK', error: 'Generación interrumpida por un reinicio del servidor' },
    });
    await this.prisma.plan.updateMany({ where: { id: { in: ids } }, data: { status: 'PUBLISHED' } });
    this.logger.warn(`${ids.length} ruta(s) interrumpidas quedaron publicadas con la plantilla`);
  }

  /** Crea el plan de una materia a partir del documento y genera el roadmap. */
  async create(studentId: string, subject: Subject, goal: string, file?: Express.Multer.File) {
    if (!file) throw new BadRequestException('Falta el documento');
    const student = await this.prisma.student.findUnique({ where: { id: studentId } });
    if (!student) throw new NotFoundException('Alumno no encontrado');
    const existing = await this.prisma.plan.findUnique({ where: { studentId_subject: { studentId, subject } } });
    if (existing) throw new ConflictException('Este alumno ya tiene una ruta en esa materia');

    const doc = await toSourceDocument(file);
    const adventure = await this.ai.generateAdventure(doc, subject, profileOf(student, goal));
    return this.prisma.plan.create({
      data: {
        studentId,
        subject,
        goal,
        documentName: file.originalname,
        sourceKind: doc.kind,
        sourceData: doc.kind === 'pdf' ? doc.base64 : doc.text,
        adventure,
        status: 'REVIEW',
      },
      omit: { sourceData: true },
    });
  }

  async get(id: string) {
    const plan = await this.prisma.plan.findUnique({
      where: { id },
      omit: { sourceData: true },
      include: {
        student: true,
        games: {
          select: { id: true, moduleIndex: true, lessonIndex: true, kind: true, status: true, error: true },
          orderBy: [{ moduleIndex: 'asc' }, { lessonIndex: 'asc' }],
        },
      },
    });
    if (!plan) throw new NotFoundException('Ruta no encontrada');
    return plan;
  }

  /** Vuelve a pedir la aventura a la IA con el mismo documento. */
  async regenerate(id: string) {
    const plan = await this.prisma.plan.findUnique({ where: { id }, include: { student: true } });
    if (!plan?.sourceData || !plan.sourceKind) throw new NotFoundException('Ruta sin documento');
    const doc: SourceDocument =
      plan.sourceKind === 'pdf' ? { kind: 'pdf', base64: plan.sourceData } : { kind: 'text', text: plan.sourceData };
    const adventure = await this.ai.generateAdventure(doc, plan.subject, profileOf(plan.student, plan.goal));
    await this.prisma.game.deleteMany({ where: { planId: id } });
    await this.prisma.plan.update({ where: { id }, data: { adventure, status: 'REVIEW' } });
    return this.get(id);
  }

  async updateAdventure(id: string, adventure: Adventure) {
    await this.prisma.plan.update({ where: { id }, data: { adventure, status: 'REVIEW' } });
    return this.get(id);
  }

  /**
   * Crea un Game por nivel (las lecciones también, para registrar su progreso) y genera
   * en segundo plano el HTML de los juegos. El front consulta el estado mientras tanto.
   */
  async publish(id: string) {
    const plan = await this.prisma.plan.findUnique({ where: { id }, include: { student: true } });
    if (!plan) throw new NotFoundException('Ruta no encontrada');
    const adventure = AdventureSchema.parse(plan.adventure);

    await this.prisma.game.deleteMany({ where: { planId: id } });
    let aiGames = 0; // los primeros juegos del mapa son los que el niño juega primero
    await this.prisma.game.createMany({
      data: adventure.stages.flatMap((stage, s) =>
        stage.levels.map((level, l) => {
          const base = { planId: id, moduleIndex: s, lessonIndex: l, kind: level.kind };
          if (level.kind === 'lesson') return { ...base, spec: { slides: level.slides.length }, status: 'READY' as const };
          const useAi = aiGames++ < MAX_AI_GAMES;
          return {
            ...base,
            spec: level.game,
            status: useAi ? ('PENDING' as const) : ('FALLBACK' as const),
            error: useAi ? null : `Límite de ${MAX_AI_GAMES} juegos con IA (AI_MAX_GAMES): usa la plantilla`,
          };
        }),
      ),
    });
    await this.prisma.plan.update({ where: { id }, data: { status: 'GENERATING' } });

    void this.generateGames(plan, adventure).catch((err) => {
      this.logger.error(err);
      return this.prisma.plan.update({ where: { id }, data: { status: 'FAILED' } });
    });
    return this.get(id);
  }

  remove(id: string) {
    return this.prisma.plan.delete({ where: { id }, select: { id: true } });
  }

  private async generateGames(plan: Plan & { student: Student }, adventure: Adventure) {
    const profile = profileOf(plan.student, plan.goal);
    const queue = await this.prisma.game.findMany({ where: { planId: plan.id, status: 'PENDING' } });
    const worker = async () => {
      for (let game = queue.shift(); game; game = queue.shift()) {
        const stage = adventure.stages[game.moduleIndex];
        const level = stage.levels[game.lessonIndex];
        if (level.kind === 'lesson') continue;
        try {
          const html = await this.ai.generateGameHtml(level, {
            adventureTitle: adventure.title,
            companion: adventure.companion,
            stageTitle: stage.title,
            concept: stage.concept,
          }, profile);
          await this.prisma.game.update({ where: { id: game.id }, data: { html, status: 'READY', error: null } });
        } catch (err) {
          // El front usa la plantilla de alternativas con el mismo contenido.
          this.logger.warn(`Juego ${game.id} usa plantilla: ${(err as Error).message}`);
          await this.prisma.game.update({
            where: { id: game.id },
            data: { status: 'FALLBACK', error: (err as Error).message },
          });
        }
      }
    };
    await Promise.all(Array.from({ length: GAME_CONCURRENCY }, worker));
    await this.prisma.plan.update({ where: { id: plan.id }, data: { status: 'PUBLISHED' } });
  }
}

export function profileOf(student: Student, goal: string): StudentProfile {
  return {
    name: student.name,
    grade: student.grade,
    characteristics: student.characteristics,
    supports: student.supports as Support[],
    goal,
  };
}

async function toSourceDocument(file: Express.Multer.File): Promise<SourceDocument> {
  const name = file.originalname.toLowerCase();
  if (file.mimetype === 'application/pdf' || name.endsWith('.pdf')) {
    return { kind: 'pdf', base64: file.buffer.toString('base64') };
  }
  if (name.endsWith('.docx')) {
    const { value } = await mammoth.extractRawText({ buffer: file.buffer });
    return { kind: 'text', text: value };
  }
  if (name.endsWith('.txt') || name.endsWith('.md')) {
    return { kind: 'text', text: file.buffer.toString('utf8') };
  }
  throw new BadRequestException('Formato no soportado: usa PDF, DOCX o TXT');
}
