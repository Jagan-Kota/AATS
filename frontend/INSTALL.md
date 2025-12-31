# Frontend Installation Guide

## Prerequisites
- Node.js 18+ 
- npm or yarn

## Installation Steps

### 1. Install Dependencies
```bash
cd frontend
npm install
```

### 2. Environment Setup
Create a `.env.local` file:
```env
NEXT_PUBLIC_API_URL=http://localhost:3000/api
```

### 3. Start Development Server
```bash
npm run dev
```

### 4. Build for Production
```bash
npm run build
npm start
```

## Troubleshooting

### TypeScript Errors
If you encounter TypeScript errors:
1. Ensure all dependencies are installed
2. Check `tsconfig.json` configuration
3. Run `npm run type-check`

### Tailwind CSS Issues
If Tailwind classes aren't working:
1. Ensure PostCSS config exists
2. Check `tailwind.config.js`
3. Verify `globals.css` imports

### Module Resolution Issues
For path alias issues (`@/`):
1. Verify `tsconfig.json` paths configuration
2. Ensure `baseUrl` is set to "."
3. Check Next.js configuration

## Required Dependencies
All dependencies are listed in `package.json`. Key packages:
- next: ^14.0.3
- react: ^18.2.0
- typescript: ^5.3.2
- tailwindcss: ^3.3.6
- axios: ^1.6.2
- @heroicons/react: ^2.0.18
