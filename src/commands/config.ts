import { getProvider } from '../providers';
import { getConfigManager } from '../config';

export async function showConfig(providerName: string): Promise<void> {
  try {
    const provider = getProvider(providerName);
    await provider.initialize();

    const config = await provider.getConfig();
    console.log(`\n🔧 Current ${provider.name.toUpperCase()} configuration:`);
    console.log(`   Account: ${config.account}`);
    console.log(`   Project: ${config.project}`);
    console.log('');

    const configManager = getConfigManager();
    const configExists = await configManager.exists();
    if (configExists) {
      const statusConfig = await configManager.load();
      console.log('📄 .envister.status.json:');
      console.log(`   Provider: ${statusConfig?.provider}`);
      console.log(`   Project ID: ${statusConfig?.projectId}`);
      if (statusConfig?.region) console.log(`   Region: ${statusConfig.region}`);
      if (statusConfig?.secretId) console.log(`   Last Secret: ${statusConfig.secretId}`);
      if (statusConfig?.secretVersion)
        console.log(`   Secret Version: ${statusConfig.secretVersion}`);
      if (statusConfig?.pullTimestamp) console.log(`   Last Pull: ${statusConfig.pullTimestamp}`);
      console.log(`   Created: ${statusConfig?.createdAt}`);
      console.log(`   Updated: ${statusConfig?.updatedAt}`);
      console.log(`   File: ${configManager.getStatusPath()}`);
      console.log('');
    }
  } catch (error) {
    console.error(`❌ Error getting configuration: ${(error as Error).message}`);
  }
}
