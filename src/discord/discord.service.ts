import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnApplicationShutdown,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  Client,
  Collection,
  GatewayIntentBits,
  Interaction,
  REST,
  Routes,
} from 'discord.js';
import {SlashCommand} from "./commands/slash.command.interface";

@Injectable()
export class DiscordService implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(DiscordService.name);
  private readonly client: Client;
  private readonly commands = new Collection<string, SlashCommand>();

  constructor(private readonly config: ConfigService) {
    this.client = new Client({ intents: [GatewayIntentBits.Guilds] });
  }

  registerCommand(command: SlashCommand): void {
    this.commands.set(command.data.name, command);
  }

  async onApplicationBootstrap(): Promise<void> {
    const token = this.config.getOrThrow<string>('DISCORD_TOKEN');
    const clientId = this.config.getOrThrow<string>('DISCORD_CLIENT_ID');

    const rest = new REST().setToken(token);
    const body = [...this.commands.values()].map(cmd => cmd.data.toJSON());
    await rest.put(Routes.applicationCommands(clientId), { body });
    this.logger.log(`Registrati ${body.length} slash command(s)`);

    this.client.on('interactionCreate', (interaction: Interaction) => {
      if (!interaction.isChatInputCommand()) return;
      const command = this.commands.get(interaction.commandName);
      if (!command) return;
      this.logger.log(`/${interaction.commandName} invocato da ${interaction.user.tag}`);
      command.execute(interaction).catch(err => {
        this.logger.error(`Errore nel comando ${interaction.commandName}`, err);
        const reply = { content: 'Si è verificato un errore.', ephemeral: true };
        if (interaction.replied || interaction.deferred) {
          interaction.followUp(reply);
        } else {
          interaction.reply(reply);
        }
      });
    });

    this.client.once('clientReady', client => {
      this.logger.log(`Bot connesso come ${client.user.tag}`);
    });

    await this.client.login(token);
  }

  async onApplicationShutdown(): Promise<void> {
    this.client.destroy();
  }
}
