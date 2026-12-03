import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIST = path.join(ROOT, 'dist');

const STATIC_FILES = [
  'index.html',
  'styles.css',
  'app.js',
  'privacy.html',
  'terms.html',
  'robots.txt',
  'sitemap.xml',
  'googlee430f807bdb08fad.html'
];

const COPY_DIRS = ['assets', 'functions'];

function copyDirRecursive(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });

let totalBytes = 0;
for (const file of STATIC_FILES) {
  const srcPath = path.join(ROOT, file);
  if (!fs.existsSync(srcPath)) {
    throw new Error(`Missing required source file: ${file}`);
  }
  const destPath = path.join(DIST, file);
  fs.copyFileSync(srcPath, destPath);
  const size = fs.statSync(destPath).size;
  totalBytes += size;
  console.log(`  built ${file} (${(size / 1024).toFixed(1)} KB)`);
}

for (const dir of COPY_DIRS) {
  const srcDir = path.join(ROOT, dir);
  if (!fs.existsSync(srcDir)) {
    throw new Error(`Missing required directory: ${dir}`);
  }
  copyDirRecursive(srcDir, path.join(DIST, dir));
  console.log(`  copied ${dir}/`);
}

// Sanity checks on built HTML
const builtHtml = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
for (const required of ['</head>', 'styles.css', 'app.js', '/api/contact', '/api/waitlist', 'contact.lagout@gmail.com']) {
  if (!builtHtml.includes(required)) {
    throw new Error(`Build verification failed: index.html missing "${required}"`);
  }
}

console.log(`Production build complete -> ${DIST} (${(totalBytes / 1024).toFixed(1)} KB core assets)`);

