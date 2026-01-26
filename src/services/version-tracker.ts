import { promises as fs } from 'fs';
import { VersionMetadata } from '../providers/types';
import { logger } from '../utils/logger';

export async function readVersionMetadata(fileName: string): Promise<VersionMetadata | null> {
  const metadataFileName = `${fileName}.envister-meta`;

  try {
    const metadataContent = await fs.readFile(metadataFileName, 'utf8');
    return JSON.parse(metadataContent);
  } catch (error) {
    return null;
  }
}

export async function saveVersionMetadata(
  fileName: string,
  metadata: VersionMetadata
): Promise<void> {
  const metadataFileName = `${fileName}.envister-meta`;

  try {
    await fs.writeFile(metadataFileName, JSON.stringify(metadata, null, 2), 'utf8');
  } catch (error) {
    logger.warn(`Warning: Could not save version metadata: ${(error as Error).message}`);
  }
}
