import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { load } from 'cheerio';

export interface DnaServerStatus {
  lastUpdate: string;
  clients: number;
}

const CACHE_TTL_MS = 5 * 60 * 1000;

@Injectable()
export class DnaService implements OnModuleInit {
  private readonly logger = new Logger(DnaService.name);
  private url: string;
  private cachedStatus: DnaServerStatus | null = null;
  private cachedAt: number | null = null;

  constructor(private readonly config: ConfigService) {}

  onModuleInit(): void {
    this.url = this.config.getOrThrow<string>('DNA_STATUS_URL');
  }

  async getServerStatus(): Promise<DnaServerStatus> {
    if (this.cachedStatus && Date.now() - this.cachedAt < CACHE_TTL_MS) {
      this.logger.debug('Returning cached status');
      return this.cachedStatus;
    }

    const { data } = await axios.get<string>(this.url, { responseType: 'text' });
    const $ = load(data);

    let lastUpdate = '';
    $('font').each((_, el) => {
      const text = $(el).text().trim();
      if (text.startsWith('Ultimo aggiornamento alle ore')) {
        lastUpdate = text.replace('Ultimo aggiornamento alle ore ', '').split('\n')[0].trim();
      }
    });

    let clients = 0;
    $('table tr').each((_, row) => {
      const cells = $(row).find('td');
      if (cells.first().text().trim() === 'Clients') {
        clients = parseInt(cells.last().text().trim(), 10) || 0;
      }
    });

    this.cachedStatus = { lastUpdate, clients };
    this.cachedAt = Date.now();
    this.logger.debug(`Status aggiornato: clients=${clients}, lastUpdate=${lastUpdate}`);
    return this.cachedStatus;
  }
}
