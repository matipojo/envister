# Contributing to Envister

Thank you for your interest in contributing to Envister! We welcome contributions from the community.

## Development Setup

1. **Fork and clone the repository**

```bash
git clone https://github.com/yourusername/envister.git
cd envister
```

2. **Install dependencies**

```bash
npm install
```

3. **Build the project**

```bash
npm run build
```

4. **Run tests**

```bash
npm test
```

## Development Workflow

### Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage
```

### Code Quality

```bash
# Lint code
npm run lint

# Fix linting issues
npm run lint:fix

# Format code
npm run format

# Check formatting
npm run format:check
```

### Building

```bash
# Build TypeScript to JavaScript
npm run build
```

### Testing Locally

After building, you can test the CLI locally:

```bash
# Link the package globally
npm link

# Now you can use envister command
envister help
```

## Project Structure

```
src/
├── cli/           # CLI entry point and help text
├── commands/      # Command implementations (pull, push, list, config)
├── auth/          # gcloud authentication
├── client/        # GCP Secret Manager client wrapper
├── services/      # Business logic (conflict resolution, version tracking)
├── utils/         # Utility functions (env parser, change detector, etc.)
└── types/         # TypeScript type definitions
```

## Coding Guidelines

- **TypeScript**: Write all code in TypeScript with proper typing
- **No JSDoc**: Code should be self-documenting with TypeScript types
- **Tests**: Every module should have a corresponding `.test.ts` file next to it
- **Formatting**: Use Prettier for consistent formatting
- **Linting**: Follow ESLint rules
- **Comments**: Only add comments when necessary to clarify complex logic

## Testing Guidelines

- **Co-located tests**: Test files should be next to the source files they test
- **Coverage**: Aim for at least 75% code coverage
- **Unit tests**: Mock external dependencies (GCP API, file system, etc.)
- **Test naming**: Use descriptive test names that explain what is being tested

## Pull Request Process

1. **Create a feature branch**

```bash
git checkout -b feature/your-feature-name
```

2. **Make your changes**
   - Write code
   - Add tests
   - Update documentation if needed

3. **Ensure quality checks pass**

```bash
npm run lint
npm run format:check
npm test
npm run build
```

4. **Commit your changes**

```bash
git add .
git commit -m "feat: add new feature"
```

Follow [Conventional Commits](https://www.conventionalcommits.org/) format:
- `feat:` for new features
- `fix:` for bug fixes
- `docs:` for documentation changes
- `test:` for test changes
- `refactor:` for code refactoring
- `chore:` for maintenance tasks

5. **Push to your fork**

```bash
git push origin feature/your-feature-name
```

6. **Create a Pull Request**
   - Go to the original repository
   - Click "New Pull Request"
   - Select your branch
   - Fill in the PR template
   - Submit for review

## Reporting Issues

When reporting issues, please include:

- **Environment**: OS, Node.js version, npm version
- **Steps to reproduce**: Clear steps to reproduce the issue
- **Expected behavior**: What you expected to happen
- **Actual behavior**: What actually happened
- **Error messages**: Full error messages and stack traces
- **Screenshots**: If applicable

## Feature Requests

We welcome feature requests! Please:

- Check existing issues to avoid duplicates
- Clearly describe the feature and its use case
- Explain why this feature would be useful
- Provide examples if possible

## Code of Conduct

- Be respectful and inclusive
- Welcome newcomers
- Focus on constructive feedback
- Keep discussions professional

## Questions?

Feel free to open an issue for questions about contributing!

## License

By contributing to Envister, you agree that your contributions will be licensed under the MIT License.

