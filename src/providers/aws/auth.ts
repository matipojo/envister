import { exec } from 'child_process';
import { promisify } from 'util';
import { logger } from '../../utils/logger';

const execAsync = promisify(exec);

export interface AwsCredentials {
  accessKeyId: string;
  secretAccessKey: string;
  sessionToken?: string;
  region?: string;
}

export interface AwsConfig {
  account: string;
  region: string;
  profile?: string;
}

export async function checkAwsCliAvailable(): Promise<boolean> {
  try {
    await execAsync('which aws');
    return true;
  } catch (error) {
    logger.error('AWS CLI is not installed or not in PATH');
    console.log('📦 Install AWS CLI with one of these methods:');
    console.log('');
    console.log('🍺 Using Homebrew (macOS):');
    console.log('   brew install awscli');
    console.log('');
    console.log('🐧 Using pip (Linux/macOS):');
    console.log('   pip install awscli');
    console.log('');
    console.log('After installation, configure with:');
    console.log('   aws configure');
    console.log('');
    return false;
  }
}

export async function checkAwsAuthentication(): Promise<boolean> {
  try {
    await execAsync('aws sts get-caller-identity');
    return true;
  } catch (error) {
    logger.warn('Not authenticated with AWS. Please configure your credentials.');
    console.log('');
    console.log('Configure AWS CLI:');
    console.log('   aws configure');
    console.log('');
    console.log('Or set environment variables:');
    console.log('   export AWS_ACCESS_KEY_ID=your-key');
    console.log('   export AWS_SECRET_ACCESS_KEY=your-secret');
    console.log('   export AWS_DEFAULT_REGION=us-east-1');
    console.log('');
    return false;
  }
}

export async function getAwsConfig(): Promise<AwsConfig> {
  try {
    const { stdout: identityOutput } = await execAsync('aws sts get-caller-identity --output json');
    const identity = JSON.parse(identityOutput);

    const { stdout: regionOutput } = await execAsync(
      'aws configure get region || echo "us-east-1"'
    );
    const region = regionOutput.trim();

    return {
      account: identity.Account || 'Unknown',
      region: region || 'us-east-1',
      profile: process.env.AWS_PROFILE,
    };
  } catch (error) {
    throw new Error('Failed to get AWS configuration. Make sure AWS CLI is properly configured.');
  }
}

export async function getAwsRegion(): Promise<string> {
  try {
    const { stdout } = await execAsync('aws configure get region');
    return stdout.trim() || 'us-east-1';
  } catch (error) {
    return process.env.AWS_DEFAULT_REGION || process.env.AWS_REGION || 'us-east-1';
  }
}

export function getAwsCredentialsFromEnv(): AwsCredentials | null {
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;
  const sessionToken = process.env.AWS_SESSION_TOKEN;
  const region = process.env.AWS_DEFAULT_REGION || process.env.AWS_REGION;

  if (accessKeyId && secretAccessKey) {
    return {
      accessKeyId,
      secretAccessKey,
      sessionToken,
      region,
    };
  }

  return null;
}

