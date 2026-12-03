import { Body, Controller, HttpCode, Post, Req } from '@nestjs/common';
import type { Request } from 'express';
import { checkPin } from './teacher.guard';

@Controller('teacher')
export class TeacherController {
  @Post('login')
  @HttpCode(200)
  login(@Req() req: Request, @Body() body: { pin?: string }) {
    checkPin(req, body?.pin);
    return { ok: true };
  }
}
