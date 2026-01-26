import { EnvVariables } from '../types';

export function parseEnvContent(content: string): EnvVariables {
  const lines = content.split('\n');
  const envVars: EnvVariables = {};

  for (const line of lines) {
    const trimmedLine = line.trim();

    if (!trimmedLine || trimmedLine.startsWith('#')) {
      continue;
    }

    const equalIndex = trimmedLine.indexOf('=');
    if (equalIndex === -1) {
      continue;
    }

    const key = trimmedLine.substring(0, equalIndex).trim();
    const value = trimmedLine.substring(equalIndex + 1).trim();

    if (key) {
      envVars[key] = value;
    }
  }

  return envVars;
}

