import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CHECKPOINTS } from './checkpoints-manifest.mjs';
import { parseCheckpointHtml } from './parser-core.mjs';
import { downloadImagesForCheckpoint } from './fetch-and-parse.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const RAW_HTML_DIR = path.join(ROOT_DIR, 'raw_html');
const DATA_DIR = path.join(ROOT_DIR, 'src', 'data');

const skipImages = process.argv.includes('--skip-images');

function matchCheckpointForFile(fileName) {
  const lower = fileName.toLowerCase();
  for (const cp of CHECKPOINTS) {
    if (lower === `${cp.slug}.html` || lower.startsWith(`${cp.slug}-`) || lower.startsWith(`${cp.slug}_`)) {
      return cp;
    }
  }
  for (const cp of CHECKPOINTS) {
    if (cp.localHtmlHints.some((hint) => lower.includes(hint))) {
      return cp;
    }
  }
  return null;
}

async function main() {
  await fs.mkdir(RAW_HTML_DIR, { recursive: true });
  await fs.mkdir(DATA_DIR, { recursive: true });

  const entries = await fs.readdir(RAW_HTML_DIR);
  const htmlFiles = entries.filter((f) => f.toLowerCase().endsWith('.html') || f.toLowerCase().endsWith('.htm'));

  if (htmlFiles.length === 0) {
    console.log('Không tìm thấy file .html nào trong thư mục raw_html/.');
    console.log('Hướng dẫn lưu file HTML thủ công:');
    for (const cp of CHECKPOINTS) {
      console.log(`  - Mở ${cp.sourceUrl} -> Nhấn Ctrl+S -> Lưu thành raw_html/${cp.slug}.html`);
    }
    process.exit(1);
  }

  console.log(`Tìm thấy ${htmlFiles.length} file HTML trong raw_html/:\n`);

  for (const file of htmlFiles) {
    const cp = matchCheckpointForFile(file);
    if (!cp) {
      console.warn(`[BỎ QUA] Không nhận diện được bài Checkpoint tương ứng cho file: ${file}`);
      continue;
    }

    const html = await fs.readFile(path.join(RAW_HTML_DIR, file), 'utf8');
    const parsed = parseCheckpointHtml(html, cp);
    const imgStats = await downloadImagesForCheckpoint(parsed, skipImages);

    const outPath = path.join(DATA_DIR, cp.fileName);
    await fs.writeFile(outPath, JSON.stringify(parsed, null, 2), 'utf8');

    console.log(
      `[OK] ${file} -> src/data/${cp.fileName} (${parsed.questionCount} câu hỏi, ${imgStats.total} ảnh)`
    );
  }
}

main().catch((err) => {
  console.error('Lỗi parse HTML local:', err);
  process.exit(1);
});
