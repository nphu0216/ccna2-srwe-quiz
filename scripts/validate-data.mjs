import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CHECKPOINTS } from './checkpoints-manifest.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT_DIR, 'src', 'data');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');

async function main() {
  let totalQuestions = 0;
  let totalSingle = 0;
  let totalMultiple = 0;
  let totalMatching = 0;
  let totalLocalImages = 0;
  let missingLocalImages = 0;
  let errors = 0;

  console.log('=== Kiểm định Dữ liệu JSON & Hình ảnh CCNA 2 SRWE ===\n');

  for (const cp of CHECKPOINTS) {
    const jsonPath = path.join(DATA_DIR, cp.fileName);
    let data;
    try {
      const raw = await fs.readFile(jsonPath, 'utf8');
      data = JSON.parse(raw);
    } catch (err) {
      console.error(`[ERROR] Không đọc được ${cp.fileName}: ${err.message}`);
      errors++;
      continue;
    }

    if (!Array.isArray(data.questions) || data.questions.length === 0) {
      console.error(`[ERROR] ${cp.fileName} không có câu hỏi nào!`);
      errors++;
      continue;
    }

    let cpSingle = 0;
    let cpMulti = 0;
    let cpMatch = 0;
    let cpExplained = 0;

    for (const q of data.questions) {
      if (!q.prompt || q.prompt.length < 3) {
        console.error(`[ERROR] ${cp.fileName} -> ${q.id} thiếu nội dung câu hỏi!`);
        errors++;
      }

      if (q.type === 'single') {
        cpSingle++;
        if (q.correctOptionIds.length !== 1) {
          console.error(
            `[ERROR] ${cp.fileName} -> ${q.id} (single) có ${q.correctOptionIds.length} đáp án đúng!`
          );
          errors++;
        }
      } else if (q.type === 'multiple') {
        cpMulti++;
        if (q.correctOptionIds.length < 1) {
          console.error(`[ERROR] ${cp.fileName} -> ${q.id} (multiple) không có đáp án đúng!`);
          errors++;
        }
      } else if (q.type === 'matching') {
        cpMatch++;
      }

      if (q.explanation) cpExplained++;

      // Check noise artifacts
      for (const opt of q.options) {
        if (opt.text.includes('ca-copy-btn') || opt.text.endsWith('Copy answer')) {
          console.error(`[ERROR] ${cp.fileName} -> ${q.id} còn sót text nút Copy trong đáp án!`);
          errors++;
        }
      }

      const imgs = [
        ...(q.images || []),
        ...q.options.map((o) => o.image).filter(Boolean),
        ...(q.explanation?.images || []),
      ];

      for (const img of imgs) {
        if (img.localSrc && img.localSrc.startsWith('/images/')) {
          const diskImg = path.join(PUBLIC_DIR, img.localSrc);
          try {
            const st = await fs.stat(diskImg);
            if (st.size > 100) {
              totalLocalImages++;
            } else {
              missingLocalImages++;
            }
          } catch {
            console.warn(`[WARN] Thiếu file ảnh local: ${img.localSrc}`);
            missingLocalImages++;
          }
        }
      }
    }

    totalQuestions += data.questions.length;
    totalSingle += cpSingle;
    totalMultiple += cpMulti;
    totalMatching += cpMatch;

    console.log(
      `[OK] ${cp.moduleRange} (${cp.title}): ${data.questions.length} câu ` +
        `(Single: ${cpSingle}, Multi: ${cpMulti}, Matching: ${cpMatch}, Có giải thích: ${cpExplained})`
    );
  }

  console.log('\n--- TỔNG KẾT ---');
  console.log(`Tổng số câu hỏi : ${totalQuestions}`);
  console.log(`  • Single Choice: ${totalSingle}`);
  console.log(`  • Multi Choice : ${totalMultiple}`);
  console.log(`  • Matching/PT  : ${totalMatching}`);
  console.log(`Ảnh lưu local    : ${totalLocalImages} (Thiếu: ${missingLocalImages})`);

  if (errors > 0) {
    console.error(`\nPhát hiện ${errors} lỗi dữ liệu!`);
    process.exit(1);
  } else {
    console.log('\nDữ liệu hợp lệ 100%!');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
