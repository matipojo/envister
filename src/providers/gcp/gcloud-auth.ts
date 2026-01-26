import { exec, spawn } from 'child_process';
import { promisify } from 'util';
import { logger } from '../../utils/logger';

const execAsync = promisify(exec);

export async function checkGcloudAvailable(): Promise<boolean> {
  try {
    await execAsync('which gcloud');
    return true;
  } catch (error) {
    logger.error('gcloud CLI is not installed or not in PATH');
    console.log('📦 Install gcloud CLI with one of these methods:');
    console.log('');
    console.log('🍺 Using Homebrew (recommended for macOS):');
    console.log('   brew install --cask google-cloud-sdk');
    console.log('');
    console.log('After installation, run:');
    console.log('   gcloud auth login');
    console.log('');
    return false;
  }
}

export function runGcloudAuthLogin(): Promise<void> {
  return new Promise((resolve, reject) => {
    const authProcess = spawn('gcloud', ['auth', 'login'], {
      stdio: 'inherit',
      shell: true,
    });

    authProcess.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`gcloud auth login exited with code ${code}`));
      }
    });

    authProcess.on('error', (error) => {
      reject(error);
    });
  });
}

export async function getGcloudToken(): Promise<string> {
  try {
    const { stdout } = await execAsync('gcloud auth print-access-token');
    return stdout.trim();
  } catch (error) {
    logger.warn('Not authenticated with gcloud. Running authentication...');
    console.log('');

    try {
      await runGcloudAuthLogin();

      console.log('');
      logger.success('Authentication successful! Retrying operation...');
      console.log('');

      const { stdout } = await execAsync('gcloud auth print-access-token');
      return stdout.trim();
    } catch (authError) {
      throw new Error(
        'Failed to authenticate with gcloud. Please try running `gcloud auth login` manually.'
      );
    }
  }
}

export async function getGcloudConfig(): Promise<{ account: string; project: string }> {
  try {
    const { stdout } = await execAsync('gcloud config list --format="json"');
    const config = JSON.parse(stdout);
    return {
      account: config.core.account,
      project: config.core.project,
    };
  } catch (error) {
    throw new Error('Failed to get gcloud configuration. Make sure gcloud is properly configured.');
  }
}

