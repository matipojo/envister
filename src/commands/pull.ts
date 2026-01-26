import { promises as fs } from 'fs';
import { getProvider } from '../providers';
import { saveVersionMetadata } from '../services/version-tracker';
import { parseEnvContent } from '../utils/env-parser';
import { compareEnvObjects, displayChanges } from '../utils/change-detector';
import { promptConfirmation } from '../utils/prompt';
import { logger } from '../utils/logger';

export async function pullSecret(
  projectId: string,
  secretId: string,
  outputFile = '.env',
  providerName: string
): Promise<string | null> {
  try {
    logger.pulling(`Pulling secret: ${secretId} from project: ${projectId} (${providerName})`);

    const provider = getProvider(providerName);
    await provider.initialize();

    const secretVersion = await provider.pullSecret(projectId, secretId);
    const secretData = secretVersion.content;

    let shouldCompare = true;
    let existingFileContent = '';

    try {
      await fs.access(outputFile);
      existingFileContent = await fs.readFile(outputFile, 'utf8');
    } catch (error) {
      shouldCompare = false;
    }

    if (shouldCompare && existingFileContent) {
      if (existingFileContent === secretData) {
        logger.success('File content is identical to current secret. No update needed.');
        return secretData;
      }

      logger.warn(`File ${outputFile} already exists with different content.`);

      const oldEnv = parseEnvContent(existingFileContent);
      const newEnv = parseEnvContent(secretData);
      const changes = compareEnvObjects(oldEnv, newEnv);

      console.log('\n📋 Pulling will make the following changes to your local file:');
      const hasChanges = displayChanges(changes);

      if (hasChanges) {
        const confirmed = await promptConfirmation();
        if (!confirmed) {
          logger.error('Operation cancelled by user.');
          return null;
        }
      }
    }

    console.log(
      shouldCompare
        ? '\n📁 Saving secret content to file...'
        : '📁 Saving secret content to file...'
    );
    await fs.writeFile(outputFile, secretData, 'utf8');

    await saveVersionMetadata(outputFile, {
      secretVersion: secretVersion.name,
      projectId,
      secretId,
      pullTimestamp: Date.now(),
      provider: provider.name,
    });

    const configManager = await import('../config');
    const manager = configManager.getConfigManager();
    await manager.updateSecretInfo(secretId, secretVersion.name);

    logger.success(`Secret content saved to: ${outputFile}`);
    logger.data(`Content size: ${secretData.length} bytes`);

    return secretData;
  } catch (error) {
    logger.error(`Error pulling secret: ${(error as Error).message}`);
    throw error;
  }
}
