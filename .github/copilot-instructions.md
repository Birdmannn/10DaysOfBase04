# AI Agent Instructions for sub-account-demo

## Project Overview
This is a React + TypeScript project built with Vite, featuring modern tooling and development practices. The project uses:
- React 19 with TypeScript
- Vite 7 for build tooling
- ESLint for code quality
- CSS modules for styling

## Key Development Workflows

### Development
- Run `npm run dev` to start the development server with HMR
- Run `npm run build` to create production build
- Run `npm run preview` to preview production build
- Run `npm run lint` to check for code quality issues

### Project Structure
```
src/
  ├── assets/     # Static assets like SVGs
  ├── App.tsx     # Main application component
  ├── App.css     # Global styles
  └── main.tsx    # Application entry point
```

### TypeScript Configuration
The project uses two TypeScript config files:
- `tsconfig.json` - Base configuration
- `tsconfig.app.json` - App-specific settings
- `tsconfig.node.json` - Node.js environment settings

### ESLint Setup
ESLint is configured with type-aware rules. When working with ESLint:
- Follow the type-checked rules configuration in `eslint.config.js`
- Respect React-specific linting rules from `eslint-plugin-react-x` and `eslint-plugin-react-dom`

## Key Patterns and Conventions
1. Use TypeScript's strict mode for all new code
2. Follow React 19 patterns with hooks and functional components
3. Use CSS modules for component-specific styling
4. Implement Hot Module Replacement (HMR) compatible code

## Integration Points
- Vite handles all build and development tooling
- React handles UI component architecture
- TypeScript provides type safety and better DX

## Common Tasks
- Adding new components: Place in `src/components/` (create if needed)
- Adding new assets: Place in `src/assets/`
- Modifying styles: Use CSS modules co-located with components
- Adding dependencies: Use `npm install` with appropriate dev/prod flag

## Performance Considerations
- The React Compiler is intentionally disabled for better dev/build performance
- Use dynamic imports for code-splitting when adding new routes/features