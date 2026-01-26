import { EnvVariables, EnvChanges } from '../types';
import { logger } from './logger';

export function compareEnvObjects(oldEnv: EnvVariables, newEnv: EnvVariables): EnvChanges {
  const changes: EnvChanges = {
    new: {},
    updated: {},
    deleted: {},
  };

  for (const [key, newValue] of Object.entries(newEnv)) {
    if (!(key in oldEnv)) {
      changes.new[key] = newValue;
    } else if (oldEnv[key] !== newValue) {
      changes.updated[key] = {
        old: oldEnv[key],
        new: newValue,
      };
    }
  }

  for (const key of Object.keys(oldEnv)) {
    if (!(key in newEnv)) {
      changes.deleted[key] = oldEnv[key];
    }
  }

  return changes;
}

export function displayChanges(changes: EnvChanges): boolean {
  const { new: newKeys, updated, deleted } = changes;
  const hasChanges =
    Object.keys(newKeys).length > 0 ||
    Object.keys(updated).length > 0 ||
    Object.keys(deleted).length > 0;

  if (!hasChanges) {
    logger.info('No changes detected between current secret and file content.');
    return false;
  }

  console.log('\n📋 Changes Summary:');
  console.log('==================');

  if (Object.keys(newKeys).length > 0) {
    console.log(`\n🆕 New keys (${Object.keys(newKeys).length}):`);
    for (const [key, value] of Object.entries(newKeys)) {
      const displayValue = value.length > 50 ? value.substring(0, 47) + '...' : value;
      console.log(`   + ${key}=${displayValue}`);
    }
  }

  if (Object.keys(updated).length > 0) {
    console.log(`\n🔄 Updated keys (${Object.keys(updated).length}):`);
    for (const [key, { old, new: newVal }] of Object.entries(updated)) {
      const displayOld = old.length > 30 ? old.substring(0, 27) + '...' : old;
      const displayNew = newVal.length > 30 ? newVal.substring(0, 27) + '...' : newVal;
      console.log(`   ~ ${key}`);
      console.log(`     - ${displayOld}`);
      console.log(`     + ${displayNew}`);
    }
  }

  if (Object.keys(deleted).length > 0) {
    console.log(`\n🗑️  Deleted keys (${Object.keys(deleted).length}):`);
    for (const [key, value] of Object.entries(deleted)) {
      const displayValue = value.length > 50 ? value.substring(0, 47) + '...' : value;
      console.log(`   - ${key}=${displayValue}`);
    }
  }

  return true;
}

