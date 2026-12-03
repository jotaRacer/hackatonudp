import { Controller, Get } from '@nestjs/common';
import { PrismaService } from './prisma/prisma.service';
import { AI_ENABLED } from './ai/ai.service';
import { aiUsage } from './ai/usage';

@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async check() {
    await this.prisma.$queryRaw`SELECT 1`;
    return { ok: true, db: 'up', ai: AI_ENABLED ? 'claude' : 'demo', aiUsage: aiUsage() };
  }
}
