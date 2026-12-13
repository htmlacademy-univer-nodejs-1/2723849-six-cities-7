import {isIP} from 'node:net';
import {IDatabaseClient} from './database-client.interface';
import {inject, injectable} from 'inversify';
import {TYPES} from '../types/di.type.js';
import {ILogger} from '../logger/logger.interface';
import {AppConfig} from '../config/config.js';
import * as mongoose from 'mongoose';

@injectable()
export class MongoDatabaseClient implements IDatabaseClient {
  constructor(
    @inject(TYPES.Logger) private readonly logger: ILogger,
    @inject(TYPES.Config) private readonly config: AppConfig
  ) {
  }

  async connect(uri?: string): Promise<void> {
    const host = this.config.get('dbHost');
    const port = this.config.get('dbPort');
    const name = this.config.get('dbName');
    const connectionUri = uri ?? this.createConnectionUri(host, port, name);

    this.logger.info(`MongoDB connecting to: ${host}:${port}, ${name}`);
    await mongoose.connect(connectionUri, { serverSelectionTimeoutMS: 5000});
    this.logger.info(`MongoDB connected to ${host}:${port}, ${name}`);
  }

  async disconnect(): Promise<void> {
    await mongoose.disconnect();
    this.logger.info('MongoDB disconnected');
  }

  private createConnectionUri(host: string | null, port: number | null, name: string | null): string {
    if (typeof host !== 'string' || isIP(host) === 0) {
      throw new Error('DB_HOST должен содержать IP-адрес MongoDB');
    }
    if (port === null || !Number.isInteger(port) || port < 1 || port > 65535) {
      throw new Error('DB_PORT должен содержать порт MongoDB от 1 до 65535');
    }
    if (typeof name !== 'string' || !name.trim()) {
      throw new Error('DB_NAME должен содержать имя базы MongoDB');
    }

    const address = isIP(host) === 6 ? `[${host}]` : host;
    return `mongodb://${address}:${port}/${encodeURIComponent(name)}`;
  }
}
