# Envister

🔐 **Your Environment Variable Minister**

A powerful command-line tool for managing cloud secrets (GCP, AWS) with intelligent change detection, conflict resolution, and confirmation prompts.

> **Note:** Envister is a CLI wrapper that executes native cloud provider CLIs (`gcloud` for GCP, `aws` for AWS) under the hood. It does not implement its own authentication or authorization - it relies entirely on the native security model and permissions of your cloud provider CLI. Your credentials, access control, and audit logs are managed by the cloud provider, not by Envister.

## ✨ Features

- 🔐 **Multi-Cloud**: Supports GCP Secret Manager and AWS Secrets Manager
- 📥 **Smart Pull**: Download secrets with overwrite protection and change preview
- 📤 **Smart Push**: Upload secrets with automatic change detection and confirmation
- 🔥 **Conflict Resolution**: Detects merge conflicts and generates patch files for manual resolution
- 📋 **List Secrets**: Browse and discover secrets in your projects
- 🔍 **Change Detection**: Automatically compares environment variables and shows differences
- ⚠️ **Safety First**: Always confirms destructive operations before proceeding
- 🌍 **Cross-Platform**: Works on macOS, Linux, and Windows

## 🚀 Quick Start

**GCP:**
```bash
gcloud auth login
envister pull my-project my-secret --provider gcp
```

**AWS:**
```bash
aws configure
envister pull my-app my-secret --provider aws
```

That's it! Config is saved to `.envister.status.json`. From now on:

```bash
envister pull    # Uses saved project + secret
envister push    # Uses saved project + secret
envister list    # List all secrets
```

### Prerequisites

**GCP:** Google Cloud CLI + `Secret Manager Secret Accessor` permission

**AWS:** AWS CLI + `secretsmanager:GetSecretValue`, `secretsmanager:PutSecretValue` permissions

## 📖 Usage

### Commands

```bash
envister init                     # Setup project (interactive or with flags)
envister pull [secret-id]         # Download secret to .env
envister push [secret-id]         # Upload .env to secret
envister list                     # List all secrets
envister config                   # Show configuration
envister help                     # Show help
```

### Options

```bash
--provider <gcp|aws>    # Cloud provider
--project <id>          # Project/app ID (overrides config)
--region <name>         # AWS region (default: us-east-1)
```

### Examples

```bash
# After init, simple commands use saved config
envister pull my-secret              # Uses config projectId
envister push my-secret              # Uses config projectId
envister list                        # Uses config projectId

# Explicit project (two positional args)
envister pull my-project my-secret
envister list other-project

# Flag-based override
envister pull --project other-project my-secret
```

### Detailed Examples

#### Pull Secret Content
```bash
# Pull to default file (.env) - uses config projectId
envister pull my-secret

# Pull with explicit project
envister pull my-project my-secret

# Pull to specific file
envister pull my-secret ./config.env

# When file exists, you'll see a preview of changes:
# ⚠️  File config.env already exists with different content.
# 
# 📋 Pulling will make the following changes to your local file:
# ==================
# 🆕 New keys (2):
#    + NEW_API_KEY=secret_value_123
#    + ANOTHER_VAR=another_value
# 
# 🔄 Updated keys (1):
#    ~ EXISTING_KEY
#      - old_value
#      + new_value
# 
# 🗑️ Deleted keys (1):
#    - REMOVED_KEY=old_value
# 
# ❓ Do you want to continue with these changes? (y/N):
```

#### Push File Content to Secret
```bash
# Push with automatic change detection (uses config projectId)
envister push my-secret

# Or with explicit project
envister push my-project my-secret

# Shows changes before confirming:
# 📋 Changes Summary:
# ==================
# 🆕 New keys (1):
#    + NEW_FEATURE_FLAG=enabled
# 
# 🔄 Updated keys (1):
#    ~ DATABASE_URL
#      - postgres://old-host/db
#      + postgres://new-host/db
# 
# ❓ Do you want to continue with these changes? (y/N):
```

#### List and Discover Secrets
```bash
# List all secrets (uses config projectId)
envister list

# Or specify project explicitly
envister list my-project-id

# Output:
# 📋 Found 5 secrets:
# 
# 1. app-config
#    Created: 2024-01-15T10:30:00.000Z
# 
# 2. database-credentials
#    Created: 2024-01-10T15:45:00.000Z
```

#### Handling Merge Conflicts
```bash
# When pushing changes that conflict with remote updates:
envister push my-secret

# Output:
# ⚠️  🔥 CONFLICT DETECTED!
# 📝 The secret has been modified by someone else since your last pull.
#
# Base version: projects/my-project/secrets/my-secret/versions/5
# Remote version: projects/my-project/secrets/my-secret/versions/7
#
# 🔍 Let's examine the three-way merge...
#
# 🔍 Three-Way Merge Analysis:
# ========================
#
# ✅ Auto-mergeable changes (2):
#    + NEW_FEATURE_FLAG (added locally)
#    ~ LOG_LEVEL (modified remotely)
#
# ❌ Conflicts requiring manual resolution (1):
#
#    🔥 DATABASE_URL:
#       Base:   postgres://localhost/mydb
#       Remote: postgres://prod-server/mydb
#       Local:  postgres://dev-server/mydb
#
# 📄 Conflict details saved to: config.conflict-patch
# 🛠️  Please resolve the conflicts manually and try pushing again.
```

#### Resolving Conflicts
```bash
# 1. Open the patch file
cat .env.conflict-patch

# 2. Edit the patch file to resolve conflicts:
# Remove conflict markers and choose the correct values

# 3. Push the resolved file
envister push my-secret .env.conflict-patch
```

## 🔥 Conflict Resolution Workflow

When multiple users work with the same secret, conflicts can occur. Envister handles this gracefully:

### Conflict Detection
1. **Version Tracking**: Each `pull` operation saves metadata about the secret version
2. **Base Version Check**: During `push`, Envister checks if the remote secret has changed
3. **Conflict Alert**: If changes conflict, a detailed analysis is provided

### Three-Way Merge Analysis
Envister performs intelligent conflict analysis:
- **Auto-Mergeable Changes**: Non-conflicting changes are identified and can be applied automatically
- **Manual Conflicts**: Changes that require human decision are highlighted
- **Safe Resolution**: All scenarios (added, modified, deleted variables) are handled

### Patch File Generation
Conflict resolution is made easy with structured patch files:
```
# Conflict for: DATABASE_URL
<<<<<<< LOCAL
DATABASE_URL=postgres://dev-server/mydb
||||||| BASE
DATABASE_URL=postgres://localhost/mydb
=======
DATABASE_URL=postgres://prod-server/mydb
>>>>>>> REMOTE
```

### Resolution Process
1. **Review**: Examine all conflicts in the generated patch file
2. **Decide**: Choose between LOCAL, BASE, REMOTE, or create a new value
3. **Clean**: Remove conflict markers and comment lines
4. **Apply**: Push the resolved patch file

## 🛡️ Safety Features

### Smart Change Detection
- **Environment Variable Parsing**: Understands KEY=VALUE format
- **Before/After Comparison**: Shows exactly what will change
- **Truncated Display**: Protects sensitive values in output
- **No Accidental Overwrites**: Always asks for confirmation

### Conflict Resolution
- **Version Tracking**: Automatically tracks secret versions during pull operations
- **Conflict Detection**: Identifies when multiple users modify the same secret
- **Three-Way Merge**: Analyzes base, remote, and local versions to find conflicts
- **Patch Generation**: Creates detailed patch files for manual conflict resolution
- **Auto-Merge**: Automatically resolves non-conflicting changes

### Error Handling
- **Clear Error Messages**: Human-readable error descriptions
- **Graceful Failures**: Handles missing permissions, network issues, etc.
- **Validation**: Checks file existence, project access, and more

## 🔧 Advanced Usage

### Working with Different File Formats

The tool automatically detects and parses environment variable files in the format:
```env
# Comments are preserved
NODE_ENV=production
API_KEY=secret-key-here
DATABASE_URL="postgres://user:pass@host:5432/db"

# Empty lines and comments are handled correctly
DEBUG=false
```


### Multiple Projects

```bash
# Your default project is saved in .envister.status.json
# Override for a single command:
envister pull other-project secret-name

# Or use the --project flag
envister pull --project other-project secret-name

# To change your default project, re-run init
envister init --provider gcp --project new-default-project
```


MIT License - see the LICENSE file for details.

## 🔗 Links

- [Google Cloud Secret Manager Documentation](https://cloud.google.com/secret-manager/docs)
- [Google Cloud CLI Installation](https://cloud.google.com/sdk/docs/install)
- [npm Package](https://www.npmjs.com/package/envister)

## 🆘 Troubleshooting

### "Failed to get access token"
```bash
gcloud auth login
gcloud auth application-default login
```

### "Project not found" or permission errors
```bash
# Verify your current project
gcloud config get-value project

# Set the correct project
gcloud config set project your-project-id

# Check your permissions
gcloud projects get-iam-policy your-project-id \
  --flatten="bindings[].members" \
  --filter="bindings.members:$(gcloud config get-value account)"
```

### "Secret not found"
- Verify the secret name is correct
- Ensure the secret exists in the specified project
- Check you have `Secret Manager Secret Accessor` permission

### "Command not found: envister"
```bash
# If installed globally
npm list -g envister

# Reinstall if necessary
npm install -g envister

# Or use npx
npx envister help
```