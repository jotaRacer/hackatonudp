import { Module } from '@nestjs/common';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { PrismaModule } from './prisma/prisma.module';
import { AiModule } from './ai/ai.module';
import { StudentsModule } from './students/students.module';
import { PlansModule } from './plans/plans.module';
import { AccessModule } from './access/access.module';
import { TeacherModule } from './teacher/teacher.module';
import { GameLibraryModule } from './game-library/game-library.module';
import { DemoModule } from './demo/demo.module';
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
    StudentsModule,
    PlansModule,
    AccessModule,
    TeacherModule,
    GameLibraryModule,
    DemoModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
