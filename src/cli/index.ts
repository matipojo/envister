#!/usr/bin/env node

import { pullSecret } from '../commands/pull';
import { pushSecret } from '../commands/push';
import { listSecretsCommand } from '../commands/list';
import { showConfig } from '../commands/config';
import { showHelp } from './help';
import { getConfigManager } from '../config/manager';
import { runInteractiveSetup, parseCliConfig, hasMinimalConfig } from '../config/setup';
import { resolveArgs } from './resolver';

export async function main(args: string[] = process.argv.slice(2)): Promise<void> {
  if (args.length === 0 || args[0] === 'help') {
    showHelp();
    return;
  }

  const command = args[0];

  if (command === 'init') {
    const cliConfig = parseCliConfig(args);

    if (hasMinimalConfig(cliConfig)) {
      const configManager = getConfigManager();
      await configManager.initialize(cliConfig.provider!, cliConfig.projectId!, cliConfig.region);
      console.log('✅ Configuration initialized successfully!');
      console.log(`📄 Created: ${configManager.getStatusPath()}`);
    } else {
      const answers = await runInteractiveSetup();
      const configManager = getConfigManager();
      await configManager.initialize(answers.provider, answers.projectId, answers.region);
      console.log('✅ Configuration saved!');
      console.log(`📄 Created: ${configManager.getStatusPath()}`);
    }
    return;
  }

  try {
    const resolved = await resolveArgs(args);

    switch (command) {
      case 'pull': {
        if (!resolved.secretId) {
          console.error(
            '❌ Missing secret-id. Provide it as argument or run a pull first to save it.'
          );
          console.error('   Usage: envister pull <secret-id>');
          process.exit(1);
        }
        await pullSecret(
          resolved.projectId,
          resolved.secretId,
          resolved.file,
          resolved.config.provider
        );
        break;
      }

      case 'push': {
        if (!resolved.secretId) {
          console.error(
            '❌ Missing secret-id. Provide it as argument or run a pull first to save it.'
          );
          console.error('   Usage: envister push <secret-id>');
          process.exit(1);
        }
        await pushSecret(
          resolved.projectId,
          resolved.secretId,
          resolved.file,
          resolved.config.provider
        );
        break;
      }

      case 'list': {
        await listSecretsCommand(resolved.projectId, resolved.config.provider);
        break;
      }

      case 'config': {
        await showConfig(resolved.config.provider);
        break;
      }

      default: {
        console.error(`❌ Unknown command: ${command}`);
        showHelp();
        process.exit(1);
      }
    }
  } catch (error) {
    console.error(`❌ Operation failed: ${(error as Error).message}`);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}
