import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import mammoth from 'mammoth';
import { RoadmapSchema, type Roadmap, type Subject } from '@hackaton/shared';
import { PrismaService } from '../prisma/prisma.service';
import { AiService, type SourceDocument } from '../ai/ai.service';

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const GAME_CONCURRENCY = 3;

@Injectable()
export class CoursesService {
  private readonly logger = new Logger(CoursesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly ai: AiService,
  ) {}

  create(data: { title: string; subject: Subject; teacherName: string }) {
    return this.prisma.course.create({ data: { ...data, joinCode: this.newJoinCode() } });
  }

  list() {
    return this.prisma.course.findMany({
      orderBy: { createdAt: 'desc' },
      select: { id: true, title: true, subject: true, status: true, joinCode: true, createdAt: true },
    });
  }

  async get(id: string) {
    const course = await this.prisma.course.findUnique({
      where: { id },
      include: {
        games: {
          select: { id: true, moduleIndex: true, lessonIndex: true, status: true, error: true },
          orderBy: [{ moduleIndex: 'asc' }, { lessonIndex: 'asc' }],
        },
      },
    });
    if (!course) throw new NotFoundException('Curso no encontrado');
    return course;
  }

  /** Sube el material del profesor y genera el roadmap con el LLM. */
  async uploadDocument(id: string, file: Express.Multer.File) {
    const course = await this.get(id);
    const doc = await this.toSourceDocument(file);
    const roadmap = await this.ai.generateRoadmap(doc, course.subject, course.title);
    return this.prisma.course.update({
      where: { id },
      data: { documentName: file.originalname, roadmap, status: 'REVIEW' },
    });
  }

  updateRoadmap(id: string, roadmap: Roadmap) {
    return this.prisma.course.update({ where: { id }, data: { roadmap, status: 'REVIEW' } });
  }

  /** Crea un Game por lección y los genera en segundo plano. El front consulta el estado. */
  async publish(id: string) {
    const course = await this.get(id);
    const roadmap = RoadmapSchema.parse(course.roadmap);

    await this.prisma.game.deleteMany({ where: { courseId: id } });
    await this.prisma.game.createMany({
      data: roadmap.modules.flatMap((m, mi) =>
        m.lessons.map((l, li) => ({ courseId: id, moduleIndex: mi, lessonIndex: li, spec: l.game })),
      ),
    });
    await this.prisma.course.update({ where: { id }, data: { status: 'GENERATING' } });

    void this.generateGames(id, roadmap).catch((err) => {
      this.logger.error(err);
      return this.prisma.course.update({ where: { id }, data: { status: 'FAILED' } });
    });
    return this.get(id);
  }

  private async generateGames(courseId: string, roadmap: Roadmap) {
    const games = await this.prisma.game.findMany({ where: { courseId } });
    const queue = [...games];
    const worker = async () => {
      for (let game = queue.shift(); game; game = queue.shift()) {
        const lesson = roadmap.modules[game.moduleIndex].lessons[game.lessonIndex];
        try {
          const html = await this.ai.generateGameHtml(lesson.game, lesson.concept);
          await this.prisma.game.update({ where: { id: game.id }, data: { html, status: 'READY' } });
        } catch (err) {
          // El front usa la plantilla del tipo de juego con el mismo spec.
          this.logger.warn(`Juego ${game.id} usa plantilla: ${(err as Error).message}`);
          await this.prisma.game.update({
            where: { id: game.id },
            data: { status: 'FALLBACK', error: (err as Error).message },
          });
        }
      }
    };
    await Promise.all(Array.from({ length: GAME_CONCURRENCY }, worker));
    await this.prisma.course.update({ where: { id: courseId }, data: { status: 'PUBLISHED' } });
  }

  /** Vista del alumno: roadmap + juegos, sin el HTML (se pide por juego). */
  async findByJoinCode(code: string) {
    const course = await this.prisma.course.findUnique({
      where: { joinCode: code.toUpperCase() },
      include: {
        games: {
          select: { id: true, moduleIndex: true, lessonIndex: true, status: true },
          orderBy: [{ moduleIndex: 'asc' }, { lessonIndex: 'asc' }],
        },
      },
    });
    if (!course || course.status !== 'PUBLISHED') throw new NotFoundException('Código no válido');
    const { roadmap, games, id, title, subject } = course;
    return { id, title, subject, roadmap, games };
  }

  async getGame(id: string) {
    const game = await this.prisma.game.findUnique({ where: { id } });
    if (!game) throw new NotFoundException('Juego no encontrado');
    return game;
  }

  private async toSourceDocument(file: Express.Multer.File): Promise<SourceDocument> {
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

  private newJoinCode() {
    return Array.from({ length: 6 }, () => CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)]).join('');
  }
}
