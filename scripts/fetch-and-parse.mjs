import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { CHECKPOINTS } from './checkpoints-manifest.mjs';
import { parseCheckpointHtml } from './parser-core.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT_DIR, 'src', 'data');
const RAW_HTML_DIR = path.join(ROOT_DIR, 'raw_html');
const PUBLIC_IMAGES_DIR = path.join(ROOT_DIR, 'public', 'images', 'checkpoints');

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

async function fetchWithRetry(url, options = {}, retries = 2) {
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        ...options,
        headers: {
          'User-Agent': USER_AGENT,
          Accept:
            options.accept ||
            'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
          Referer: 'https://itexamanswers.net/',
          ...(options.headers || {}),
        },
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} ${res.statusText} for ${url}`);
      }
      return res;
    } catch (err) {
      lastErr = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 700 * (attempt + 1)));
      }
    }
  }
  throw lastErr;
}

function safeImageFileName(remoteUrl, prefix) {
  try {
    const parsed = new URL(remoteUrl);
    const base = path.basename(parsed.pathname);
    const ext = path.extname(base).toLowerCase() || '.png';
    const cleanBase = base
      .replace(ext, '')
      .replace(/[^a-zA-Z0-9_-]+/g, '-')
      .slice(0, 48);
    const hash = crypto.createHash('md5').update(remoteUrl).digest('hex').slice(0, 6);
    return `${prefix}-${cleanBase || 'img'}-${hash}${ext}`;
  } catch {
    const hash = crypto.createHash('md5').update(remoteUrl).digest('hex').slice(0, 10);
    return `${prefix}-${hash}.png`;
  }
}

export async function downloadImagesForCheckpoint(checkpointData, skipDownload = false) {
  const cpImgDir = path.join(PUBLIC_IMAGES_DIR, checkpointData.slug);
  await fs.mkdir(cpImgDir, { recursive: true });

  const allImageRefs = [];
  for (const q of checkpointData.questions) {
    q.images.forEach((img, idx) => allImageRefs.push({ img, prefix: `q${q.sequenceNumber}-${idx + 1}` }));
    q.options.forEach((opt, idx) => {
      if (opt.image) {
        allImageRefs.push({ img: opt.image, prefix: `q${q.sequenceNumber}-opt${idx + 1}` });
      }
    });
    if (q.explanation?.images) {
      q.explanation.images.forEach((img, idx) =>
        allImageRefs.push({ img, prefix: `q${q.sequenceNumber}-exp${idx + 1}` })
      );
    }
  }

  let downloaded = 0;
  let cached = 0;
  let failed = 0;

  // Download with concurrency of 4
  const concurrency = 4;
  for (let i = 0; i < allImageRefs.length; i += concurrency) {
    const batch = allImageRefs.slice(i, i + concurrency);
    await Promise.all(
      batch.map(async ({ img, prefix }) => {
        if (!img.remoteSrc) return;
        const fileName = safeImageFileName(img.remoteSrc, prefix);
        const diskPath = path.join(cpImgDir, fileName);
        const publicUrl = `/images/checkpoints/${checkpointData.slug}/${fileName}`;

        try {
          const stat = await fs.stat(diskPath);
          if (stat.size > 100) {
            img.localSrc = publicUrl;
            cached++;
            return;
          }
        } catch {
          // does not exist yet
        }

        if (skipDownload) {
          img.localSrc = img.remoteSrc;
          return;
        }

        try {
          const res = await fetchWithRetry(
            img.remoteSrc,
            { accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8' },
            2
          );
          const buf = Buffer.from(await res.arrayBuffer());
          if (buf.length > 100) {
            await fs.writeFile(diskPath, buf);
            img.localSrc = publicUrl;
            downloaded++;
          } else {
            img.localSrc = img.remoteSrc;
            failed++;
          }
        } catch (err) {
          console.warn(`  [WARN] Could not download image ${img.remoteSrc}: ${err.message}`);
          img.localSrc = img.remoteSrc;
          failed++;
        }
      })
    );
  }

  return { total: allImageRefs.length, downloaded, cached, failed };
}

async function main() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.mkdir(RAW_HTML_DIR, { recursive: true });
  await fs.mkdir(PUBLIC_IMAGES_DIR, { recursive: true });

  const forceRefetch = process.argv.includes('--force');

  console.log(`=== CCNA 2 v7 (SRWE) Full Exam Scraper & Parser (${CHECKPOINTS.length} exams) ===\n`);

  for (const cp of CHECKPOINTS) {
    console.log(`[${cp.order}/${CHECKPOINTS.length}] ${cp.moduleRange}: ${cp.title}`);
    const rawHtmlPath = path.join(RAW_HTML_DIR, `${cp.slug}.html`);
    let html = '';

    if (!forceRefetch) {
      try {
        const cached = await fs.readFile(rawHtmlPath, 'utf8');
        if (cached.length > 5000) {
          html = cached;
          console.log(`  -> Using cached raw_html/${cp.slug}.html (${(html.length / 1024).toFixed(1)} KB)`);
        }
      } catch {
        // not cached yet
      }
    }

    if (!html) {
      try {
        const res = await fetchWithRetry(cp.sourceUrl);
        html = await res.text();
        await fs.writeFile(rawHtmlPath, html, 'utf8');
        console.log(`  -> Fetched & saved raw HTML (${(html.length / 1024).toFixed(1)} KB) to raw_html/${cp.slug}.html`);
      } catch (err) {
        console.error(`  [ERROR] Direct fetch failed (${err.message}) and no cached raw_html/${cp.slug}.html! Skipping ${cp.slug}.`);
        continue;
      }
    }

    const parsed = parseCheckpointHtml(html, cp);
    const singleCount = parsed.questions.filter((q) => q.type === 'single').length;
    const multiCount = parsed.questions.filter((q) => q.type === 'multiple').length;
    const matchCount = parsed.questions.filter((q) => q.type === 'matching').length;

    console.log(
      `  -> Parsed ${parsed.questionCount} questions (Single: ${singleCount}, Multiple: ${multiCount}, Matching/Exhibit: ${matchCount})`
    );

    const imgStats = await downloadImagesForCheckpoint(parsed, false);
    console.log(
      `  -> Images: ${imgStats.total} total (${imgStats.downloaded} downloaded, ${imgStats.cached} cached, ${imgStats.failed} fallback-remote)\n`
    );

    const outPath = path.join(DATA_DIR, cp.fileName);
    await fs.writeFile(outPath, JSON.stringify(parsed, null, 2), 'utf8');
  }

  console.log('Done! Run `npm run validate:data` to verify dataset integrity.');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error('Fatal error:', err);
    process.exit(1);
  });
}
