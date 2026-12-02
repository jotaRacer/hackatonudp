import { Module } from '@nestjs/common';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { PrismaModule } from './prisma/prisma.module';
import { AiModule } from './ai/ai.module';
import { CoursesModule } from './courses/courses.module';
import { ProgressModule } from './progress/progress.module';
import { HealthController } from './health.controller';

@Module({
  imports: [
    // En producción Nest sirve el build de React (apps/web/dist): un solo servicio.
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '..', '..', 'web', 'dist'),
      exclude: ['/api/{*path}'],
    }),
    PrismaModule,
    AiModule,
    CoursesModule,
    ProgressModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
