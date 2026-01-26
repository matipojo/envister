import { getProvider } from '../providers';
import { logger } from '../utils/logger';

export async function listSecretsCommand(projectId: string, providerName: string): Promise<void> {
  try {
    logger.info(`Listing secrets in project: ${projectId} (${providerName})`);

    const provider = getProvider(providerName);
    await provider.initialize();

    const secrets = await provider.listSecrets(projectId);

    console.log(`\n📋 Found ${secrets.length} secrets:\n`);

    secrets.forEach((secret, index) => {
      const createTime = secret.createTime ? secret.createTime.toISOString() : 'Unknown';

      console.log(`${index + 1}. ${secret.name}`);
      console.log(`   Created: ${createTime}`);
      console.log('');
    });
  } catch (error) {
    logger.error(`Error listing secrets: ${(error as Error).message}`);
    throw error;
  }
}
