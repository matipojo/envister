export const logger = {
  success: (message: string) => console.log(`✅ ${message}`),
  error: (message: string) => console.error(`❌ ${message}`),
  warn: (message: string) => console.log(`⚠️  ${message}`),
  info: (message: string) => console.log(`📋 ${message}`),
  pulling: (message: string) => console.log(`📥 ${message}`),
  pushing: (message: string) => console.log(`📤 ${message}`),
  file: (message: string) => console.log(`📁 ${message}`),
  data: (message: string) => console.log(`📊 ${message}`),
  lock: (message: string) => console.log(`🔐 ${message}`),
  fire: (message: string) => console.log(`🔥 ${message}`),
  search: (message: string) => console.log(`🔍 ${message}`),
  tool: (message: string) => console.log(`🛠️  ${message}`),
  tip: (message: string) => console.log(`💡 ${message}`),
  rocket: (message: string) => console.log(`🚀 ${message}`),
};

