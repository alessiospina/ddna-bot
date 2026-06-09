import { Module } from '@nestjs/common';
import { DnaService } from './dna.service';

@Module({
  providers: [DnaService],
  exports: [DnaService],
})
export class DnaModule {}
