# AWS Secrets Manager Provider

This provider integrates Envister with AWS Secrets Manager for managing environment secrets in AWS.

## Prerequisites

1. **AWS CLI** - Install and configure:
   ```bash
   # macOS (Homebrew)
   brew install awscli
   
   # Linux/macOS (pip)
   pip install awscli
   
   # Windows
   # Download from: https://aws.amazon.com/cli/
   ```

2. **AWS Credentials** - Configure one of:
   ```bash
   # Option 1: AWS CLI configuration
   aws configure
   
   # Option 2: Environment variables
   export AWS_ACCESS_KEY_ID=your-key
   export AWS_SECRET_ACCESS_KEY=your-secret
   export AWS_DEFAULT_REGION=us-east-1
   ```

3. **IAM Permissions** - Your AWS user/role needs:
   - `secretsmanager:GetSecretValue` (for reading)
   - `secretsmanager:PutSecretValue` (for updating)
   - `secretsmanager:CreateSecret` (for creating)
   - `secretsmanager:ListSecrets` (for listing)
   - `secretsmanager:DescribeSecret` (for metadata)

## Usage

### Basic Commands

```bash
# Pull secret from AWS Secrets Manager
envister pull my-app my-secret --provider aws

# Push secret to AWS Secrets Manager
envister push my-app my-secret .env --provider aws

# List secrets in AWS
envister list my-app --provider aws

# Show AWS configuration
envister config --provider aws
```

## Secret Naming Convention

AWS provider uses a hierarchical naming structure:

```
project-id/secret-id
```

**Example:**
- Project ID: `my-app`
- Secret ID: `production-env`
- AWS Secret Name: `my-app/production-env`

This allows:
- Logical grouping of secrets by project
- Easy filtering when listing secrets
- Consistent naming across providers

## Features

### Authentication Methods

1. **AWS CLI Credentials** (Recommended)
   ```bash
   aws configure
   # Follows: ~/.aws/credentials and ~/.aws/config
   ```

2. **Environment Variables**
   ```bash
   export AWS_ACCESS_KEY_ID=AKIAIOSFODNN7EXAMPLE
   export AWS_SECRET_ACCESS_KEY=wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY
   export AWS_DEFAULT_REGION=us-east-1
   ```

3. **IAM Roles** (EC2, ECS, Lambda)
   - Automatic when running on AWS infrastructure
   - No credentials needed

### Region Support

```bash
# Set via environment variable
export AWS_DEFAULT_REGION=eu-west-1

# Or via AWS CLI
aws configure set region eu-west-1
```

### Automatic Secret Creation

If a secret doesn't exist, it will be created automatically on first push:

```bash
# Creates 'my-app/new-secret' if it doesn't exist
envister push my-app new-secret .env --provider aws
```

### Version Management

AWS Secrets Manager automatically versions secrets:

```bash
# Get latest version (default)
envister pull my-app my-secret --provider aws

# Get specific version
envister pull my-app my-secret --version abc123 --provider aws
```

## Examples

### Complete Workflow

```bash
# 1. Configure AWS
aws configure

# 2. Create a .env file
echo "DATABASE_URL=postgres://localhost/mydb" > .env
echo "API_KEY=secret-key-123" >> .env

# 3. Push to AWS Secrets Manager
envister push my-app production-env .env --provider aws

# 4. On another machine, pull the secret
envister pull my-app production-env --provider aws

# 5. List all secrets for the project
envister list my-app --provider aws
```

### Multi-Environment Setup

```bash
# Development environment
envister push my-app dev-env .env.dev --provider aws

# Staging environment
envister push my-app staging-env .env.staging --provider aws

# Production environment
envister push my-app prod-env .env.prod --provider aws
```

### Cross-Region Usage

```bash
# Store in us-east-1
AWS_DEFAULT_REGION=us-east-1 envister push my-app my-secret --provider aws

# Retrieve from eu-west-1 (must replicate first)
AWS_DEFAULT_REGION=eu-west-1 envister pull my-app my-secret --provider aws
```

## Architecture

### File Structure

```
providers/aws/
├── index.ts           # AwsSecretProvider class
├── auth.ts            # AWS authentication & configuration
├── secrets-client.ts  # AWS SDK wrapper
└── *.test.ts         # Tests
```

### Provider Class

```typescript
export class AwsSecretProvider implements SecretProvider {
  readonly name = 'aws';
  
  async initialize(): Promise<void>
  async pullSecret(projectId: string, secretId: string): Promise<SecretVersion>
  async pushSecret(projectId: string, secretId: string, content: string): Promise<SecretVersion>
  async listSecrets(projectId: string): Promise<Secret[]>
  // ... more methods
}
```

## Comparison with GCP

| Feature | AWS | GCP |
|---------|-----|-----|
| **Service** | AWS Secrets Manager | Cloud Secret Manager |
| **Authentication** | AWS CLI / IAM | gcloud CLI |
| **Region** | Configurable | Per-project |
| **Versioning** | Automatic | Automatic |
| **Pricing** | Per secret + API calls | Per version + API calls |
| **Naming** | Hierarchical paths | Flat names |

## Troubleshooting

### "AWS CLI is not installed"

```bash
# Install AWS CLI
brew install awscli  # macOS
pip install awscli   # Linux/macOS

# Verify installation
aws --version
```

### "Not authenticated with AWS"

```bash
# Configure credentials
aws configure

# Or set environment variables
export AWS_ACCESS_KEY_ID=your-key
export AWS_SECRET_ACCESS_KEY=your-secret

# Verify authentication
aws sts get-caller-identity
```

### "Secret not found"

```bash
# List available secrets
envister list my-app --provider aws

# Check AWS region
aws configure get region

# Verify secret name format (project-id/secret-id)
aws secretsmanager describe-secret --secret-id my-app/my-secret
```

### "Access Denied"

Ensure your AWS user/role has the required permissions:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "secretsmanager:GetSecretValue",
        "secretsmanager:PutSecretValue",
        "secretsmanager:CreateSecret",
        "secretsmanager:ListSecrets",
        "secretsmanager:DescribeSecret"
      ],
      "Resource": "*"
    }
  ]
}
```

## Limitations

1. **Secret Size**: AWS Secrets Manager has a 65KB limit per secret
2. **API Rate Limits**: Throttling may occur with high-frequency operations
3. **Cross-Region**: Secrets are region-specific (replication required)
4. **Naming**: Secret names must be unique within a region

## Best Practices

1. **Use IAM Roles** when running on AWS infrastructure
2. **Enable Rotation** for sensitive secrets in AWS console
3. **Tag Secrets** for better organization and cost tracking
4. **Use Separate Secrets** for different environments
5. **Monitor Usage** with AWS CloudWatch
6. **Enable Encryption** with AWS KMS for sensitive data

## Resources

- [AWS Secrets Manager Documentation](https://docs.aws.amazon.com/secretsmanager/)
- [AWS CLI Configuration](https://docs.aws.amazon.com/cli/latest/userguide/cli-configure-files.html)
- [AWS SDK for JavaScript v3](https://docs.aws.amazon.com/AWSJavaScriptSDK/v3/latest/)
- [IAM Permissions](https://docs.aws.amazon.com/secretsmanager/latest/userguide/auth-and-access.html)

