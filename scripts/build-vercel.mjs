import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const outDir = path.join(root, '.vercel', 'output');
const staticDir = path.join(outDir, 'static');
const funcDir = path.join(outDir, 'functions', 'api', 'index.func');

// 1. Clean previous Vercel Build Output
fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(staticDir, { recursive: true });
fs.mkdirSync(funcDir, { recursive: true });

// 2. Build Vite frontend into dist/ and copy to .vercel/output/static
execSync('npm run build', { stdio: 'inherit', cwd: root });
fs.cpSync(path.join(root, 'dist'), staticDir, { recursive: true });

// 3. Bundle the entire Express API (including express & qrcode, keeping Node built-ins external)
//    into a single self-contained CommonJS serverless function with zero runtime .ts imports.
const handlerPath = path.join(funcDir, 'index.cjs');
execSync(
  [
    'npx esbuild server/vercel-entry.ts',
    '--bundle',
    '--platform=node',
    '--target=node22',
    '--format=cjs',
    '--external:node:*',
    '--external:pg-native',
    '--outfile=' + JSON.stringify(handlerPath),
  ].join(' '),
  { stdio: 'inherit', cwd: root }
);

// Ensure CommonJS default export is the Express app handler directly for Vercel's Node launcher
const bundled = fs.readFileSync(handlerPath, 'utf8');
fs.writeFileSync(
  handlerPath,
  `${bundled}\nif (module.exports && typeof module.exports.default === 'function') { module.exports = module.exports.default; }\n`,
  'utf8'
);

// 4. Write Vercel Build Output API function config
fs.writeFileSync(
  path.join(funcDir, '.vc-config.json'),
  JSON.stringify(
    {
      runtime: 'nodejs22.x',
      handler: 'index.cjs',
      launcherType: 'Nodejs',
      shouldAddHelpers: true,
      maxDuration: 30,
    },
    null,
    2
  ) + '\n',
  'utf8'
);

// 5. Write Vercel Build Output API v3 routing config
fs.writeFileSync(
  path.join(outDir, 'config.json'),
  JSON.stringify(
    {
      version: 3,
      routes: [
        { src: '^/api/(.*)$', dest: '/api/index' },
        { handle: 'filesystem' },
        { src: '/(.*)', dest: '/index.html' },
      ],
    },
    null,
    2
  ) + '\n',
  'utf8'
);

console.log('Vercel Build Output v3 generated cleanly at .vercel/output');
