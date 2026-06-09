import { Injectable, OnModuleInit } from '@nestjs/common';
import { ChatInputCommandInteraction, EmbedBuilder, SlashCommandBuilder } from 'discord.js';
import { DiscordService } from '../discord.service';
import { SlashCommand } from './slash.command.interface';
import { DnaService } from '../../dna/dna.service';

@Injectable()
export class StatusCommand implements SlashCommand, OnModuleInit {
  readonly data = new SlashCommandBuilder()
    .setName('status')
    .setDescription('Mostra lo stato attuale del server DNA');

  constructor(
    private readonly discord: DiscordService,
    private readonly dna: DnaService,
  ) {}

  onModuleInit(): void {
    this.discord.registerCommand(this);
  }

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    await interaction.deferReply();

    const status = await this.dna.getServerStatus();

    const embed = new EmbedBuilder()
      .setTitle('DNA Shard — Status')
      .setColor(0x5b86f7)
      .addFields(
        { name: 'Clients online', value: String(status.clients), inline: true },
        { name: 'Ultimo aggiornamento', value: status.lastUpdate, inline: true },
      );

    await interaction.editReply({ embeds: [embed] });
  }
}
