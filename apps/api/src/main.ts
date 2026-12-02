import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { AI_ENABLED } from './ai/ai.service';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api');
  app.enableCors();
  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port);
  console.log(`API escuchando en http://localhost:${port}/api`);
  if (!AI_ENABLED) console.warn('⚠️  Modo demo: sin ANTHROPIC_API_KEY. Rutas de ejemplo y juegos con plantilla.');
}
bootstrap();
