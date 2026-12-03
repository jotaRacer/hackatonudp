import { Controller, Get, NotFoundException, Param } from '@nestjs/common';
import { readdir, readFile } from 'fs/promises';
import { resolve } from 'path';

/**
 * Juegos HTML de ejemplo guardados como archivos (apps/api/games/*.html), NO dentro del código del front.
 * Se sirven en tiempo de ejecución por el mismo camino que usarán los juegos generados por el LLM
 * (que vendrán de la columna Game.html en la BD).
 */
const DIR = resolve(process.cwd(), 'games');

@Controller('game-library')
export class GameLibraryController {
  @Get()
  async list() {
    const files = await readdir(DIR).catch(() => []);
    return files.filter((f) => f.endsWith('.html')).map((f) => ({ slug: f.replace(/\.html$/, '') }));
  }

  @Get(':slug')
  async get(@Param('slug') slug: string) {
    if (!/^[a-z0-9-]+$/.test(slug)) throw new NotFoundException();
    const html = await readFile(resolve(DIR, `${slug}.html`), 'utf8').catch(() => null);
    if (!html) throw new NotFoundException('Juego no encontrado');
    return { slug, html };
  }
}
