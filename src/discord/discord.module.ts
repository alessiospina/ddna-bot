import { Module } from '@nestjs/common';
import { DiscordService } from './discord.service';
import { StatusCommand } from './commands/status.command';
import { DnaModule } from '../dna/dna.module';

@Module({
  imports: [DnaModule],
  providers: [DiscordService, StatusCommand],
})
export class DiscordModule {}
