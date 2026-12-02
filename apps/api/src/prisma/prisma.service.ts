import { Injectable } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

// Prisma conecta de forma diferida en la primera consulta: el server arranca aunque la BD no esté configurada.
@Injectable()
export class PrismaService extends PrismaClient {}
