import { promises as fs } from 'fs';
import * as path from 'path';
import { SecretProvider, VersionMetadata } from '../providers/types';
import { ConflictInfo, Conflict, ConflictChange, MergeAnalysis } from '../types';
import { parseEnvContent } from '../utils/env-parser';
import { logger } from '../utils/logger';

export async function detectConflict(
  provider: SecretProvider,
  projectId: string,
  secretId: string,
  localContent: string,
  baseMetadata: VersionMetadata | null
): Promise<ConflictInfo> {
  if (!baseMetadata) {
    return { hasConflict: false };
  }

  try {
    const currentVersion = await provider.getSecretVersion(projectId, secretId);
    const currentRemoteContent = currentVersion.content;

    if (currentVersion.name === baseMetadata.secretVersion) {
      return { hasConflict: false };
    }

    let baseContent = '';
    try {
      const baseVersionNumber = baseMetadata.secretVersion.split('/').pop() || 'latest';
      const baseVersion = await provider.getSecretVersion(
        projectId,
        secretId,
        baseVersionNumber
      );
      baseContent = baseVersion.content;
    } catch (error) {
      logger.warn(`Warning: Could not retrieve base version ${baseMetadata.secretVersion}`);
      return {
        hasConflict: true,
        baseContent: '',
        remoteContent: currentRemoteContent,
        localContent,
        baseVersion: baseMetadata.secretVersion,
        remoteVersion: currentVersion.name,
      };
    }

    return {
      hasConflict: true,
      baseContent,
      remoteContent: currentRemoteContent,
      localContent,
      baseVersion: baseMetadata.secretVersion,
      remoteVersion: currentVersion.name,
    };
  } catch (error) {
    logger.warn(`Warning: Could not check for conflicts: ${(error as Error).message}`);
    return { hasConflict: false };
  }
}

export function analyzeMerge(
  baseContent: string,
  remoteContent: string,
  localContent: string
): MergeAnalysis {
  const baseEnv = parseEnvContent(baseContent);
  const remoteEnv = parseEnvContent(remoteContent);
  const localEnv = parseEnvContent(localContent);

  const allKeys = new Set([
    ...Object.keys(baseEnv),
    ...Object.keys(remoteEnv),
    ...Object.keys(localEnv),
  ]);

  const conflicts: Conflict[] = [];
  const autoMergeableChanges: ConflictChange[] = [];

  for (const key of allKeys) {
    const baseValue = baseEnv[key];
    const remoteValue = remoteEnv[key];
    const localValue = localEnv[key];

    if (baseValue === remoteValue && baseValue === localValue) {
      continue;
    } else if (baseValue === remoteValue && baseValue !== localValue) {
      autoMergeableChanges.push({
        key,
        type:
          localValue === undefined
            ? 'local_deleted'
            : baseValue === undefined
            ? 'local_added'
            : 'local_modified',
        baseValue,
        remoteValue,
        localValue,
      });
    } else if (baseValue === localValue && baseValue !== remoteValue) {
      autoMergeableChanges.push({
        key,
        type:
          remoteValue === undefined
            ? 'remote_deleted'
            : baseValue === undefined
            ? 'remote_added'
            : 'remote_modified',
        baseValue,
        remoteValue,
        localValue,
      });
    } else {
      conflicts.push({
        key,
        baseValue,
        remoteValue,
        localValue,
      });
    }
  }

  return { conflicts, autoMergeableChanges };
}

export function displayConflictSummary(
  conflicts: Conflict[],
  autoMergeableChanges: ConflictChange[]
): void {
  logger.search('Three-Way Merge Analysis:');
  console.log('========================\n');

  if (autoMergeableChanges.length > 0) {
    logger.success(`Auto-mergeable changes (${autoMergeableChanges.length}):`);
    for (const change of autoMergeableChanges) {
      switch (change.type) {
        case 'local_added':
          console.log(`   + ${change.key} (added locally)`);
          break;
        case 'local_modified':
          console.log(`   ~ ${change.key} (modified locally)`);
          break;
        case 'local_deleted':
          console.log(`   - ${change.key} (deleted locally)`);
          break;
        case 'remote_added':
          console.log(`   + ${change.key} (added remotely)`);
          break;
        case 'remote_modified':
          console.log(`   ~ ${change.key} (modified remotely)`);
          break;
        case 'remote_deleted':
          console.log(`   - ${change.key} (deleted remotely)`);
          break;
      }
    }
    console.log('');
  }

  if (conflicts.length > 0) {
    logger.error(`Conflicts requiring manual resolution (${conflicts.length}):`);
    for (const conflict of conflicts) {
      console.log(`\n   🔥 ${conflict.key}:`);

      const maxLen = 40;
      const baseDisplay =
        conflict.baseValue === undefined
          ? '(not set)'
          : conflict.baseValue.length > maxLen
          ? conflict.baseValue.substring(0, maxLen - 3) + '...'
          : conflict.baseValue;
      const remoteDisplay =
        conflict.remoteValue === undefined
          ? '(not set)'
          : conflict.remoteValue.length > maxLen
          ? conflict.remoteValue.substring(0, maxLen - 3) + '...'
          : conflict.remoteValue;
      const localDisplay =
        conflict.localValue === undefined
          ? '(not set)'
          : conflict.localValue.length > maxLen
          ? conflict.localValue.substring(0, maxLen - 3) + '...'
          : conflict.localValue;

      console.log(`      Base:   ${baseDisplay}`);
      console.log(`      Remote: ${remoteDisplay}`);
      console.log(`      Local:  ${localDisplay}`);
    }
    console.log('');
  } else {
    console.log('🎉 No conflicts detected! All changes can be auto-merged.');
  }
}

export async function generateConflictPatch(
  patchFileName: string,
  conflicts: Conflict[],
  autoMergeableChanges: ConflictChange[],
  baseVersion: string,
  remoteVersion: string,
  originalFile: string
): Promise<string> {
  const timestamp = new Date().toISOString();
  const lines: string[] = [];

  lines.push('# Envister Conflict Resolution Patch');
  lines.push(`# Generated: ${timestamp}`);
  lines.push(`# Original file: ${originalFile}`);
  lines.push(`# Base version: ${baseVersion}`);
  lines.push(`# Remote version: ${remoteVersion}`);
  lines.push('#');
  lines.push('# This file contains conflicts that need manual resolution.');
  lines.push('# After resolving conflicts, save this file and push it using:');
  lines.push(`#   envister push <project-id> <secret-id> "${patchFileName}"`);
  lines.push('#');
  lines.push('# Legend:');
  lines.push('#   <<<<<<< LOCAL - Your changes');
  lines.push('#   ||||||| BASE - Common ancestor');
  lines.push('#   ======= - Separator');
  lines.push('#   >>>>>>> REMOTE - Remote changes');
  lines.push('');

  if (autoMergeableChanges.length > 0) {
    lines.push('# ==========================================');
    lines.push('# AUTO-MERGEABLE CHANGES (already applied)');
    lines.push('# ==========================================');
    lines.push('');

    for (const change of autoMergeableChanges) {
      const value = change.localValue !== undefined ? change.localValue : change.remoteValue;
      if (value !== undefined) {
        lines.push(`${change.key}=${value}`);
      }
    }
    lines.push('');
  }

  if (conflicts.length > 0) {
    lines.push('# ==========================================');
    lines.push('# CONFLICTS REQUIRING MANUAL RESOLUTION');
    lines.push('# ==========================================');
    lines.push('');

    for (const conflict of conflicts) {
      lines.push(`# Conflict for: ${conflict.key}`);
      lines.push('<<<<<<< LOCAL');
      if (conflict.localValue !== undefined) {
        lines.push(`${conflict.key}=${conflict.localValue}`);
      } else {
        lines.push(`# ${conflict.key} (deleted locally)`);
      }
      lines.push('||||||| BASE');
      if (conflict.baseValue !== undefined) {
        lines.push(`${conflict.key}=${conflict.baseValue}`);
      } else {
        lines.push(`# ${conflict.key} (not in base version)`);
      }
      lines.push('=======');
      if (conflict.remoteValue !== undefined) {
        lines.push(`${conflict.key}=${conflict.remoteValue}`);
      } else {
        lines.push(`# ${conflict.key} (deleted remotely)`);
      }
      lines.push('>>>>>>> REMOTE');
      lines.push('');
    }

    lines.push('# ==========================================');
    lines.push('# RESOLUTION INSTRUCTIONS');
    lines.push('# ==========================================');
    lines.push('#');
    lines.push('# 1. For each conflict above, choose the correct value:');
    lines.push('#    - Keep LOCAL version: delete BASE/REMOTE sections, keep LOCAL');
    lines.push('#    - Keep REMOTE version: delete LOCAL/BASE sections, keep REMOTE');
    lines.push('#    - Keep BASE version: delete LOCAL/REMOTE sections, keep BASE');
    lines.push('#    - Create new value: replace entire conflict block with your choice');
    lines.push('#    - Delete variable: remove the entire conflict block');
    lines.push('#');
    lines.push('# 2. Remove all conflict markers (<<<<<<< ======= >>>>>>>)');
    lines.push('# 3. Remove all comment lines starting with #');
    lines.push('# 4. Save this file');
    lines.push('# 5. Push the resolved file');
    lines.push('');
  }

  if (conflicts.length === 0 && autoMergeableChanges.length > 0) {
    lines.push('# ==========================================');
    lines.push('# CLEAN MERGED RESULT');
    lines.push('# ==========================================');
    lines.push('#');
    lines.push('# All changes were auto-merged successfully.');
    lines.push('# You can review and push this file as-is.');
    lines.push('');
  }

  const patchContent = lines.join('\n');
  await fs.writeFile(patchFileName, patchContent, 'utf8');

  return patchFileName;
}

export async function handleConflict(
  baseContent: string,
  remoteContent: string,
  localContent: string,
  originalFile: string,
  baseVersion: string,
  remoteVersion: string
): Promise<string> {
  const analysis = analyzeMerge(baseContent, remoteContent, localContent);
  displayConflictSummary(analysis.conflicts, analysis.autoMergeableChanges);

  const patchFileName = `${path.basename(
    originalFile,
    path.extname(originalFile)
  )}.conflict-patch`;
  await generateConflictPatch(
    patchFileName,
    analysis.conflicts,
    analysis.autoMergeableChanges,
    baseVersion,
    remoteVersion,
    originalFile
  );

  return patchFileName;
}
