import { promises as fs } from 'fs';
import { getProvider, SecretVersion } from '../providers';
import { readVersionMetadata } from '../services/version-tracker';
import { detectConflict, handleConflict } from '../services/conflict-resolver';
import { parseEnvContent } from '../utils/env-parser';
import { compareEnvObjects, displayChanges } from '../utils/change-detector';
import { promptConfirmation } from '../utils/prompt';
import { logger } from '../utils/logger';

export async function pushSecret(
  projectId: string,
  secretId: string,
  inputFile = '.env',
  providerName: string
): Promise<SecretVersion | null> {
  try {
    logger.search(
      `Comparing ${inputFile} with secret: ${secretId} in project: ${projectId} (${providerName})`
    );

    try {
      await fs.access(inputFile);
    } catch (error) {
      throw new Error(`File not found: ${inputFile}`);
    }

    const fileContent = await fs.readFile(inputFile, 'utf8');
    const provider = getProvider(providerName);
    await provider.initialize();

    let existingContent = '';
    let shouldCompare = true;

    try {
      const version = await provider.getSecretVersion(projectId, secretId);
      existingContent = version.content;
    } catch (error) {
      const err = error as any;
      if (err.code === 5 || err.message?.includes('not found')) {
        console.log('📝 Secret does not exist yet, creating new secret...');
        shouldCompare = false;
      } else {
        logger.warn(
          'Could not retrieve existing secret for comparison, proceeding without comparison...'
        );
        shouldCompare = false;
      }
    }

    const baseMetadata = await readVersionMetadata(inputFile);

    if (baseMetadata && baseMetadata.provider === provider.name) {
      const conflictInfo = await detectConflict(
        provider,
        projectId,
        secretId,
        fileContent,
        baseMetadata
      );

      if (conflictInfo.hasConflict) {
        logger.warn('🔥 CONFLICT DETECTED!');
        console.log('📝 The secret has been modified by someone else since your last pull.');
        console.log(`\nBase version: ${conflictInfo.baseVersion}`);
        console.log(`Remote version: ${conflictInfo.remoteVersion}`);
        console.log(`\n🔍 Let's examine the three-way merge...\n`);

        const patchFileName = await handleConflict(
          conflictInfo.baseContent || '',
          conflictInfo.remoteContent || '',
          conflictInfo.localContent || '',
          inputFile,
          conflictInfo.baseVersion || '',
          conflictInfo.remoteVersion || ''
        );

        console.log(`\n📄 Conflict details saved to: ${patchFileName}`);
        logger.tool('Please resolve the conflicts manually and try pushing again.');
        logger.tip(
          'Tip: After resolving conflicts, pull the latest version first, then push your changes.'
        );

        return null;
      }
    }

    if (shouldCompare && existingContent) {
      if (existingContent === fileContent) {
        logger.success('File content is identical to current secret. No update needed.');
        return null;
      }

      const oldEnv = parseEnvContent(existingContent);
      const newEnv = parseEnvContent(fileContent);
      const changes = compareEnvObjects(oldEnv, newEnv);

      const hasChanges = displayChanges(changes);

      if (hasChanges) {
        const confirmed = await promptConfirmation();
        if (!confirmed) {
          logger.error('Operation cancelled by user.');
          return null;
        }
      }
    }

    logger.rocket('Updating secret...');
    const version = await provider.pushSecret(projectId, secretId, fileContent);

    logger.success('Secret updated successfully!');
    logger.data(`New version: ${version.name}`);
    logger.data(`Content size: ${fileContent.length} bytes`);

    return version;
  } catch (error) {
    logger.error(`Error pushing secret: ${(error as Error).message}`);
    throw error;
  }
}
