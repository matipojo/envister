export function showHelp(): void {
  console.log(`
🔐 Envister - Multi-Cloud Secrets Manager (GCP, AWS)

USAGE
  envister <command> [args] [options]

COMMANDS
  init                    Setup project (interactive or with flags)
  pull [secret-id]        Download secret to .env
  push [secret-id]        Upload .env to secret
  list                    List all secrets
  config                  Show configuration
  help                    Show this help

OPTIONS
  --provider <gcp|aws>    Cloud provider
  --project <id>          Project/app ID
  --region <name>         AWS region (default: us-east-1)

QUICK START

n
  # First time (saves config for future use)
  $ envister pull my-project my-secret --provider gcp

  # Daily use (no args needed!)
  $ envister pull
  $ envister push
  $ envister list

EXAMPLES

  # GCP
  envister pull my-gcp-project my-secret --provider gcp

  # AWS
  envister pull my-app my-secret --provider aws --region us-east-1

  # After first pull, just:
  envister pull
  envister push

  # Override for one command
  envister pull other-project other-secret

PROVIDERS
  gcp → Google Cloud Secret Manager (requires: gcloud CLI)
  aws → AWS Secrets Manager (requires: AWS CLI)

SETUP
  GCP: gcloud auth login
  AWS: aws configure

MORE INFO
  Docs: https://github.com/yourusername/envister
  Config file: .envister.status.json (auto-generated, commit to git)
`);
}
