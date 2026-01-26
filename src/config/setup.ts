import * as readline from 'readline';
import { listProviders } from '../providers';
import { logger } from '../utils/logger';

interface SetupAnswers {
  provider: string;
  projectId: string;
  region?: string;
}

function question(rl: readline.Interface, prompt: string): Promise<string> {
  return new Promise((resolve) => {
    rl.question(prompt, (answer) => {
      resolve(answer.trim());
    });
  });
}

export async function runInteractiveSetup(prefilledProjectId?: string, prefilledSecretId?: string): Promise<SetupAnswers> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  console.log('\n🔐 Welcome to Envister!\n');
  console.log('Let\'s set up your project configuration.\n');

  if (prefilledProjectId || prefilledSecretId) {
    console.log('📋 Detected from command:');
    if (prefilledProjectId) console.log(`   Project ID: ${prefilledProjectId}`);
    if (prefilledSecretId) console.log(`   Secret ID: ${prefilledSecretId}`);
    console.log('');
  }

  try {
    const availableProviders = listProviders();
    console.log('📦 Available providers:');
    availableProviders.forEach((p, i) => console.log(`   ${i + 1}. ${p}`));
    console.log('');

    let provider = '';
    while (!provider) {
      const answer = await question(rl, '❓ Which provider do you want to use? (gcp/aws): ');
      const normalizedAnswer = answer.toLowerCase();

      if (availableProviders.includes(normalizedAnswer)) {
        provider = normalizedAnswer;
      } else {
        console.log(`   ❌ Invalid provider. Choose from: ${availableProviders.join(', ')}`);
      }
    }

    console.log('');
    let projectId = prefilledProjectId || '';
    while (!projectId) {
      if (provider === 'gcp') {
        projectId = await question(rl, '❓ What is your GCP Project ID? ');
      } else if (provider === 'aws') {
        projectId = await question(
          rl,
          '❓ What is your project name (used as secret prefix)? '
        );
      } else {
        projectId = await question(rl, '❓ What is your project ID? ');
      }

      if (!projectId) {
        console.log('   ❌ Project ID is required');
      }
    }

    let region: string | undefined;
    if (provider === 'aws') {
      console.log('');
      const regionAnswer = await question(
        rl,
        '❓ AWS Region (press Enter for us-east-1): '
      );
      region = regionAnswer || 'us-east-1';
    }

    console.log('');
    logger.success('Configuration complete!');
    console.log('');
    console.log('📋 Your configuration:');
    console.log(`   Provider: ${provider}`);
    console.log(`   Project ID: ${projectId}`);
    if (region) console.log(`   Region: ${region}`);
    console.log('');
    console.log('💾 This will be saved to .envister.status.json');
    console.log('✅ Commit this file to git so your team uses the same configuration');
    console.log('');

    return { provider, projectId, region };
  } finally {
    rl.close();
  }
}

export function parseCliConfig(args: string[]): Partial<SetupAnswers> {
  const config: Partial<SetupAnswers> = {};

  const providerIndex = args.indexOf('--provider');
  if (providerIndex !== -1 && args[providerIndex + 1]) {
    config.provider = args[providerIndex + 1];
  }

  const projectIndex = args.indexOf('--project');
  if (projectIndex !== -1 && args[projectIndex + 1]) {
    config.projectId = args[projectIndex + 1];
  }

  const regionIndex = args.indexOf('--region');
  if (regionIndex !== -1 && args[regionIndex + 1]) {
    config.region = args[regionIndex + 1];
  }

  return config;
}

export function hasMinimalConfig(config: Partial<SetupAnswers>): boolean {
  return !!(config.provider && config.projectId);
}

