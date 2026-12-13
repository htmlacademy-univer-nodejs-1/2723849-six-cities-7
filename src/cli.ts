#!/usr/bin/env node
import 'reflect-metadata';
import { CLIApplication } from './cli/cli-application.js';
import { HelpCommand } from './cli/commands/help.command.js';
import { VersionCommand } from './cli/commands/version.command.js';
import { ImportCommand } from './cli/commands/import.command.js';
import { GenerateCommand } from './cli/commands/generate.command.js';
import type { ILogger } from './shared/logger/logger.interface.js';
import { container } from './container.js';
import {TYPES} from './shared/types/di.type.js';

const logger = container.get<ILogger>(TYPES.Logger);
const cli = container.get(CLIApplication);

cli.register(container.get(ImportCommand));
cli.register(container.get(GenerateCommand));
cli.register(container.get(HelpCommand));
cli.register(container.get(VersionCommand));

cli.run(process.argv.slice(2)).catch((error: unknown) => {
  logger.error('CLI command failed', error);
  process.exitCode = 1;
});
