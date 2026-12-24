/**
 * REVERA METABOLIC HEALTH — Production Hosting Packager (`dist/`)
 * Packages all HTML pages, CSS, JS, images/icons/3D assets, and Node.js server
 * runtime into `dist/` with clean data files and post-build verification.
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

const ROOT_FILES = [
  'index.html',
  'about.html',
  'calculators.html',
  'contact.html',
  'disclaimer.html',
  'faq.html',
  'legal.html',
  'privacy-policy.html',
  'services.html',
  'terms-and-conditions.html',
  'testimonials.html',
  'robots.txt',
  'sitemap.xml',
  'server.js',
  'package.json',
  'package-lock.json'
];

const COPY_DIRS = [
  'assets',
  'css',
  'js',
  'services',
  'node_modules'
];

function copyRecursive(src, dest) {
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src)) {
      copyRecursive(path.join(src, entry), path.join(dest, entry));
    }
  } else {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
}

function walkFiles(dir) {
  let out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out = out.concat(walkFiles(full));
    else out.push(full);
  }
  return out;
}

function verifyDistAssets() {
  const files = walkFiles(DIST_DIR);
  const missing = [];

  for (const filePath of files) {
    if (!/\.(html|css|js|xml)$/i.test(filePath)) continue;
    const content = fs.readFileSync(filePath, 'utf8');
    const relDir = path.dirname(filePath);
    const regex = /(?:src|href)=["']([^"']+)["']|url\(["']?([^"')]+)["']?\)/g;
    let match;

    while ((match = regex.exec(content))) {
      const ref = (match[1] || match[2] || '').trim();
      if (
        !ref ||
        ref.startsWith('#') ||
        ref.startsWith('data:') ||
        ref.startsWith('mailto:') ||
        ref.startsWith('tel:') ||
        ref.startsWith('javascript:') ||
        /^https?:\/\//i.test(ref)
      ) {
        continue;
      }
      const cleanRef = ref.split('#')[0].split('?')[0];
      if (!cleanRef) continue;
      const resolved = cleanRef.startsWith('/')
        ? path.join(DIST_DIR, cleanRef.slice(1))
        : path.resolve(relDir, cleanRef);
      if (!fs.existsSync(resolved)) {
        missing.push({
          file: path.relative(DIST_DIR, filePath),
          ref
        });
      }
    }
  }

  return missing;
}

function build() {
  console.log('Packing REVERA Metabolic Health for hosting into dist/...');

  fs.rmSync(DIST_DIR, { recursive: true, force: true });
  fs.mkdirSync(DIST_DIR, { recursive: true });

  for (const fileName of ROOT_FILES) {
    const src = path.join(ROOT_DIR, fileName);
    if (!fs.existsSync(src)) {
      throw new Error(`Missing required root file: ${fileName}`);
    }
    fs.copyFileSync(src, path.join(DIST_DIR, fileName));
  }

  for (const dirName of COPY_DIRS) {
    const src = path.join(ROOT_DIR, dirName);
    if (!fs.existsSync(src)) {
      throw new Error(`Missing required directory: ${dirName}`);
    }
    copyRecursive(src, path.join(DIST_DIR, dirName));
  }

  // Clean production data stores (do not ship dev test bookings)
  const distDataDir = path.join(DIST_DIR, 'data');
  fs.mkdirSync(distDataDir, { recursive: true });
  fs.writeFileSync(
    path.join(distDataDir, 'bookings.json'),
    JSON.stringify({ bookings: [] }, null, 2) + '\n',
    'utf8'
  );
  fs.writeFileSync(
    path.join(distDataDir, 'inquiries.json'),
    JSON.stringify({ inquiries: [] }, null, 2) + '\n',
    'utf8'
  );

  // Safe environment template (no live secrets in dist/)
  fs.writeFileSync(
    path.join(DIST_DIR, '.env.example'),
    [
      '# REVERA Metabolic Health — Hosting Environment Variables',
      'PORT=4000',
      'SMTP_HOST=smtp.gmail.com',
      'SMTP_PORT=587',
      'SMTP_USER=your-email@gmail.com',
      'SMTP_PASS=your-app-password',
      'NOTIFY_EMAIL=reverametabolichealth@gmail.com',
      ''
    ].join('\n'),
    'utf8'
  );

  // Defensive Apache rules if dist/ is ever placed in a static Apache web root
  fs.writeFileSync(
    path.join(DIST_DIR, '.htaccess'),
    [
      'DirectoryIndex index.html',
      '<FilesMatch "^(\\.env.*|server\\.js|package(-lock)?\\.json)$">',
      '  Require all denied',
      '</FilesMatch>',
      'RedirectMatch 403 ^/(data|node_modules)(/|$)',
      ''
    ].join('\n'),
    'utf8'
  );

  const missingRefs = verifyDistAssets();
  if (missingRefs.length > 0) {
    console.error('Missing asset references in dist/:', missingRefs);
    process.exit(1);
  }

  const distFiles = walkFiles(DIST_DIR);
  const totalBytes = distFiles.reduce((acc, f) => acc + fs.statSync(f).size, 0);
  console.log(`Built dist/ successfully: ${distFiles.length} app/asset files (${(totalBytes / 1024 / 1024).toFixed(2)} MB) + node_modules.`);
}

build();
