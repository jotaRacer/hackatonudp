import { Module } from '@nestjs/common';
import { GameLibraryController } from './game-library.controller';

@Module({ controllers: [GameLibraryController] })
export class GameLibraryModule {}
