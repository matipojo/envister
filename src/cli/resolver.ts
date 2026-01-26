import { getConfigManager } from '../config/manager';
import { runInteractiveSetup, parseCliConfig } from '../config/setup';

export interface ResolvedConfig {
  provider: string;
  projectId: string;
  region?: string;
  secretId?: string;
}

export interface ResolvedArgs {
  config: ResolvedConfig;
  command: string;
  projectId: string;
  secretId?: string;
  file?: string;
}

export function removeConfigFlags(args: string[]): string[] {
  const flagsToRemove = ['--provider', '--project', '--region'];
  const result: string[] = [];

  for (let i = 0; i < args.length; i++) {
    if (flagsToRemove.includes(args[i])) {
      i++;
      continue;
    }
    result.push(args[i]);
  }

  return result;
}

function extractPositionalArgs(args: string[]): string[] {
  const result: string[] = [];
  // Skip command (first arg) and flags with their values
  for (let i = 1; i < args.length; i++) {
    if (args[i].startsWith('--')) {
      i++; // Skip the flag value
      continue;
    }
    result.push(args[i]);
  }
  return result;
}

async function resolveBaseConfig(args: string[]): Promise<ResolvedConfig> {
  const configManager = getConfigManager();
  const cliConfig = parseCliConfig(args);
  const positionalArgs = extractPositionalArgs(args);

  const existingConfig = await configManager.load();

  // Only use first positional arg as projectId when NO config file exists
  if (positionalArgs[0] && !cliConfig.projectId && !existingConfig) {
    cliConfig.projectId = positionalArgs[0];
  }
  if (existingConfig) {
    // Update config if provider changed
    if (cliConfig.provider && cliConfig.provider !== existingConfig.provider) {
      await configManager.update({
        provider: cliConfig.provider,
        region: cliConfig.region,
      });
    }
    return {
      provider: cliConfig.provider || existingConfig.provider,
      projectId: cliConfig.projectId || existingConfig.projectId,
      region: cliConfig.region || existingConfig.region,
      secretId: existingConfig.secretId,
    };
  }

  // If we have both projectId and provider, initialize directly
  if (cliConfig.projectId && cliConfig.provider) {
    await configManager.initialize(cliConfig.provider, cliConfig.projectId, cliConfig.region);
    return {
      provider: cliConfig.provider,
      projectId: cliConfig.projectId,
      region: cliConfig.region,
    };
  }

  // No config found, run interactive setup
  console.log("📝 No configuration found. Let's set up your project.\n");
  const answers = await runInteractiveSetup(cliConfig.projectId, positionalArgs[1]);
  await configManager.initialize(answers.provider, answers.projectId, answers.region);

  return answers;
}

export async function resolveArgs(args: string[]): Promise<ResolvedArgs> {
  const command = args[0];
  const config = await resolveBaseConfig(args);
  const positionalArgs = extractPositionalArgs(args);

  let projectId: string;
  let secretId: string | undefined;
  let file: string | undefined;

  // Commands that don't use secretId (only optional projectId)
  const projectOnlyCommands = ['list', 'config'];
  const isProjectOnlyCommand = projectOnlyCommands.includes(command);

  if (isProjectOnlyCommand) {
    // For list/config: single arg is projectId, not secretId
    projectId = positionalArgs[0] || config.projectId;
    secretId = undefined;
    file = undefined;
  } else if (positionalArgs.length >= 2) {
    // <command> <projectId> <secretId> [file]
    projectId = positionalArgs[0];
    secretId = positionalArgs[1];
    file = positionalArgs[2];
  } else if (positionalArgs.length === 1) {
    // <command> <secretId> [file] - use projectId from config
    projectId = config.projectId;
    secretId = positionalArgs[0];
    file = positionalArgs[1];
  } else {
    // No positional args - use everything from config
    projectId = config.projectId;
    secretId = config.secretId;
    file = undefined;
  }

  return {
    config,
    command,
    projectId,
    secretId,
    file,
  };
}

// Keep old export for backwards compatibility during transition
export async function resolveConfig(
  args: string[]
): Promise<ResolvedConfig & { secretId?: string }> {
  const resolved = await resolveArgs(args);
  return {
    ...resolved.config,
    secretId: resolved.secretId,
  };
}
