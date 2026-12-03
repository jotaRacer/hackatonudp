import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { AI_ENABLED } from './ai/ai.service';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.set('trust proxy', 1); // Railway pone un proxy delante: req.ip = IP real del cliente
  app.setGlobalPrefix('api');
  app.enableCors();
  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port);
  console.log(`API escuchando en http://localhost:${port}/api`);
  if (!AI_ENABLED) console.warn('⚠️  Modo demo: sin ANTHROPIC_API_KEY. Rutas de ejemplo y juegos con plantilla.');
}
bootstrap();
