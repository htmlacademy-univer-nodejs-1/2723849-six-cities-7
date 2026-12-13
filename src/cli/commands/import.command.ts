import {ICommand} from './command.interface.js';
import chalk from 'chalk';
import {TSVFileReader} from '../../shared/file-reader/tsv-file-reader.js';
import {inject, injectable} from 'inversify';
import {ILogger} from '../../shared/logger/logger.interface.js';
import {TYPES} from '../../shared/types/di.type.js';
import {IUserService} from '../../shared/modules/user/user-service.interface.js';
import {IOfferService} from '../../shared/modules/offer/offer-service.interface.js';
import {parseOffer} from '../../shared/helpers/offer.js';
import type {IDatabaseClient} from '../../shared/database-client/database-client.interface.js';
import type {AppConfig} from '../../shared/config/config.js';

@injectable()
export class ImportCommand implements ICommand {
  constructor(@inject(TYPES.Logger) private readonly logger: ILogger,
              @inject(TSVFileReader) private readonly reader: TSVFileReader,
              @inject(TYPES.OfferService) private readonly offerService: IOfferService,
              @inject(TYPES.UserService) private readonly userService: IUserService,
              @inject(TYPES.DatabaseClient) private readonly databaseClient: IDatabaseClient,
              @inject(TYPES.Config) private readonly config: AppConfig
  ) {
  }

  async execute(args: string[]): Promise<void> {
    const [filename] = args;
    if (!filename) {
      throw new Error(chalk.red('No filename provided'));
    }
    if (!filename.endsWith('.tsv')) {
      throw new Error(chalk.red('Expected tsv file'));
    }
    if (!this.config.get('salt').trim()) {
      throw new Error('SALT должен быть непустой строкой');
    }

    await this.databaseClient.connect();
    try {
      await this.importOffers(filename);
    } finally {
      await this.databaseClient.disconnect();
    }
  }

  private async importOffers(filename: string): Promise<void> {
    let count = 0;

    for await (const fields of this.reader.read(filename)) {
      let offer: ReturnType<typeof parseOffer>;
      try {
        offer = parseOffer(fields);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        throw new Error(`Запись TSV №${count + 1}: ${message}`);
      }

      const {author: authorData, rating, ...offerData} = offer;
      let author = await this.userService.findByEmail(authorData.email);

      if (!author) {
        author = await this.userService.create({
          name: authorData.name,
          email: authorData.email,
          avatar: authorData.avatar,
          password: authorData.password,
          userType: authorData.type === 'Pro' ? 'pro' : 'regular'
        });
      }

      await this.offerService.create({
        ...offerData,
        author: author._id
      }, rating);

      count++;
    }

    console.log(chalk.green(`Imported ${count} offers`));
    this.logger.info('Imported successfully', {count, filename});
  }

  getName(): string {
    return '--import';
  }
}
