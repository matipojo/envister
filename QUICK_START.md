# Quick Start Guide

## 🚀 Get Started in 60 Seconds

### For AWS Users

```bash
# 1. Install
npm install -g envister

# 2. Configure AWS
aws configure

# 3. Pull your first secret
envister pull my-app production-env --provider aws

# ✅ .envister.status.json created automatically!

# 4. From now on, just use:
envister pull my-app production-env
envister push my-app production-env .env
```

### For GCP Users

```bash
# 1. Install
npm install -g envister

# 2. Authenticate
gcloud auth login

# 3. Pull your first secret
envister pull my-project my-secret --provider gcp

# ✅ .envister.status.json created automatically!

# 4. From now on, just use:
envister pull my-project my-secret
envister push my-project my-secret .env
```

## 📖 How It Works

### The Magic: `.envister.status.json`

**First Command:**
```bash
$ envister pull my-app prod-env --provider aws
📥 Pulling secret: prod-env from project: my-app (aws)
✅ Secret content saved to: .env
📊 Content size: 245 bytes
📋 Provider: aws (saved to .envister.status.json)
```

**Generated `.envister.status.json`:**
```json
{
  "version": "1.0.0",
  "provider": "aws",
  "projectId": "my-app",
  "createdAt": "2024-12-20 22:30:00",
  "updatedAt": "2024-12-20 22:30:00"
}
```

**Next Command (No --provider needed!):**
```bash
$ envister push my-app prod-env .env
📤 Pushing file: .env to secret: prod-env in project: my-app (aws)
🚀 Updating secret...
✅ Secret updated successfully!
📋 Provider: aws (saved to .envister.status.json)
```

## 🎯 Three Ways to Choose Provider

### 1. **Explicit Flag** (Highest Priority)
```bash
envister pull my-app my-secret --provider aws
envister pull my-app my-secret --provider gcp
```
✅ Always works, updates .envister.status.json

### 2. **Auto from Lock File** (Smart Default)
```bash
envister pull my-app my-secret
```
✅ Uses provider from .envister.status.json  
✅ Perfect for repeated operations

### 3. **Interactive Setup** (First Time)
```bash
envister pull my-app my-secret
```
✅ If no .envister.status.json exists, runs interactive setup  
✅ Creates .envister.status.json for next time

## 🌟 Real-World Examples

### Example 1: Team Using AWS

```bash
# Team Lead
envister pull my-app prod-env --provider aws
git add .envister.status.json
git commit -m "Configure project to use AWS"
git push

# Team Member (clones repo)
git clone ...
cd project
envister pull my-app prod-env  # Automatically uses AWS! 🎉
```

### Example 2: Multi-Environment Project

```bash
# Production (AWS)
cd production/
envister pull prod-app prod-secrets --provider aws
# Creates production/.envister.status.json → aws

# Staging (GCP)
cd ../staging/
envister pull stage-app stage-secrets --provider gcp
# Creates staging/.envister.status.json → gcp

# Each directory remembers its provider!
```

### Example 3: Switching Providers

```bash
# Currently using GCP (from .envister.status.json)
envister pull my-app my-secret
# Uses GCP

# Switch to AWS
envister pull my-app my-secret --provider aws
# Now .envister.status.json shows "lastUsedProvider": "aws"

# All future commands use AWS
envister push my-app my-secret .env
# Uses AWS automatically
```

## 🔍 Checking Your Configuration

```bash
$ envister config

🔧 Current AWS configuration:
   Account: 123456789
   Project: us-east-1

📄 .envister.status.json:
   Last used provider: aws
   Config file: /path/to/.envister.status.json
```

## 📋 Recommended Git Workflow

### What to Commit

```bash
git add .envister.status.json        # ✅ COMMIT - Team configuration
git add .env.example          # ✅ COMMIT - Template
```

### What NOT to Commit

```bash
# Already in .gitignore:
.env                          # ❌ Never commit secrets!
.env.production               # ❌ Contains secrets
*.envister-meta               # ❌ Version tracking (local only)
*.conflict-patch              # ❌ Conflict resolution (local only)
```

## 🎭 Advanced Scenarios

### Migrating from GCP to AWS

```bash
# 1. Current state: Using GCP
envister pull my-project my-secret
# (uses GCP from .envister.status.json)

# 2. Pull from GCP one last time
envister pull my-project my-secret --provider gcp

# 3. Push to AWS
envister push my-project my-secret .env --provider aws
# .envister.status.json now uses AWS

# 4. Team updates
git add .envister.status.json
git commit -m "Migrate from GCP to AWS"
git push

# 5. All team members now use AWS automatically!
```

### Per-Secret Provider (Mixed)

```bash
# Some secrets in AWS
envister pull my-app aws-secret --provider aws

# Some secrets in GCP
envister pull my-app gcp-secret --provider gcp

# Lock file tracks last used (gcp in this case)
# Always use explicit --provider for mixed scenarios
```

## 💡 Tips

1. **First command?** Use `--provider` to set preference
2. **CI/CD?** Always use `--provider` flag for explicitness
3. **Team project?** Commit `.envister.status.json` to share config
4. **Multiple projects?** Each directory can have its own `.envister.status.json`
5. **Forgot provider?** Run `envister config` to check

## 🚨 Important Notes

- ✅ `.envister.status.json` is **safe to commit** - contains no secrets
- ✅ File updates **automatically** on every command
- ✅ **No manual editing** required
- ✅ Works like `package-lock.json` - version controlled configuration
- ⚠️ Don't confuse with `.env` files (which contain actual secrets)

## Example Project Structure

```
my-project/
├── .env                    # ❌ Don't commit (secrets)
├── .env.example            # ✅ Commit (template)
├── .envister.status.json          # ✅ Commit (provider config)
├── .env.envister-meta      # ❌ Don't commit (local tracking)
├── .gitignore
└── package.json
```

## Questions?

- **What if I delete `.envister.status.json`?** No problem! Specify `--provider` on next command
- **Can I edit it manually?** Not recommended - Envister will overwrite it
- **Does it store secrets?** No - only provider names and metadata
- **Do I need it?** No, but it makes life easier for teams
- **What's the version field?** Config file format version (for future changes)

---

**Next Steps:**
- See [README.md](README.md) for full documentation
- See [CONFIG.md](CONFIG.md) for detailed configuration info
- See [PROVIDERS.md](PROVIDERS.md) for provider-specific guides

