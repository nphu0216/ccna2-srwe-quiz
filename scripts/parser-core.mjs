import * as cheerio from 'cheerio';

const BASE_ORIGIN = 'https://itexamanswers.net';

function cleanWhitespace(str) {
  return (str || '')
    .replace(/\u00a0/g, ' ')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

function extractTextWithBreaks(el, $) {
  const $clone = $(el).clone();
  $clone.find('br').replaceWith('\n');
  return cleanWhitespace($clone.text());
}

function cleanCodeText(str) {
  return (str || '')
    .replace(/\u00a0/g, ' ')
    .replace(/\r\n/g, '\n')
    .replace(/^\n+|\n+$/g, '');
}

function resolveImageUrl(imgEl, $) {
  const candidates = [
    $(imgEl).attr('data-lazy-src'),
    $(imgEl).attr('data-src'),
    $(imgEl).attr('data-orig-file'),
    $(imgEl).attr('src'),
  ].filter(Boolean);

  for (const raw of candidates) {
    if (raw.startsWith('data:image/')) continue;
    try {
      return new URL(raw, BASE_ORIGIN).href;
    } catch {
      continue;
    }
  }

  const srcset = $(imgEl).attr('srcset') || $(imgEl).attr('data-lazy-srcset');
  if (srcset) {
    const firstPart = srcset.split(',')[0]?.trim().split(/\s+/)[0];
    if (firstPart && !firstPart.startsWith('data:')) {
      try {
        return new URL(firstPart, BASE_ORIGIN).href;
      } catch {
        // ignore
      }
    }
  }
  return null;
}

function extractImagesFromElement(el, $) {
  const images = [];
  const seen = new Set();

  const imgNodes = $(el).is('img') ? [el] : $(el).find('img').toArray();
  for (const img of imgNodes) {
    const remoteSrc = resolveImageUrl(img, $);
    if (!remoteSrc || seen.has(remoteSrc)) continue;
    if (remoteSrc.includes('/smilies/') || remoteSrc.includes('emoji')) continue;
    seen.add(remoteSrc);

    const alt = cleanWhitespace($(img).attr('alt') || '');
    const captionEl = $(img).closest('.wp-caption, figure').find('.wp-caption-text, figcaption').first();
    const caption = captionEl.length ? cleanWhitespace(captionEl.text()) : '';

    images.push({
      localSrc: '',
      remoteSrc,
      alt: alt || caption || 'CCNA Exhibit',
      caption,
    });
  }
  return images;
}

function extractTableData(tableEl, $) {
  const headers = [];
  const rows = [];

  $(tableEl)
    .find('tr')
    .each((rowIdx, tr) => {
      const ths = $(tr).find('th');
      if (rowIdx === 0 && ths.length > 0) {
        ths.each((_, th) => headers.push(extractTextWithBreaks(th, $)));
      } else {
        const cells = [];
        $(tr)
          .find('td, th')
          .each((_, cell) => cells.push(extractTextWithBreaks(cell, $)));
        if (cells.some(Boolean)) {
          rows.push(cells);
        }
      }
    });

  if (headers.length === 0 && rows.length === 0) return null;
  return { headers, rows };
}

function isRedStyle(styleAttr) {
  if (!styleAttr) return false;
  const s = styleAttr.toLowerCase().replace(/\s+/g, '');
  return (
    s.includes('color:#ff0000') ||
    s.includes('color:#f00') ||
    s.includes('color:red') ||
    s.includes('color:#e00') ||
    s.includes('color:#cc0000') ||
    s.includes('color:rgb(255,0,0)')
  );
}

function isOptionMarkedCorrect(el, $) {
  const $el = $(el);
  if ($el.hasClass('correct_answer') || $el.find('.correct_answer').length > 0) {
    return true;
  }
  if (isRedStyle($el.attr('style'))) {
    return true;
  }
  let hasRedChild = false;
  $el.find('span, strong, b, font, p').each((_, child) => {
    const style = $(child).attr('style') || '';
    const color = ($(child).attr('color') || '').toLowerCase();
    if (isRedStyle(style) || color === 'red' || color === '#ff0000') {
      const coloredText = cleanWhitespace($(child).text());
      if (coloredText.length > 0) {
        hasRedChild = true;
      }
    }
  });
  return hasRedChild;
}

function parseChooseCount(promptText) {
  const match = promptText.match(/\(?\bchoose\s+(two|three|four|2|3|4)\b\.?\)?/i);
  if (!match) return null;
  const token = match[1].toLowerCase();
  const map = { two: 2, '2': 2, three: 3, '3': 3, four: 4, '4': 4 };
  return map[token] || null;
}

function parseExplanationBox(boxEl, $) {
  const paragraphs = [];
  const bullets = [];
  const codeBlocks = [];
  const tables = [];
  const images = extractImagesFromElement(boxEl, $);

  const $clone = $(boxEl).clone();
  $clone.find('.cbc-code-bar, .ca-copy-btn, button, script, style').remove();

  $clone.find('pre').each((_, pre) => {
    const code = cleanCodeText($(pre).text());
    if (code) codeBlocks.push(code);
    $(pre).closest('.cbc-code-wrapper').length
      ? $(pre).closest('.cbc-code-wrapper').remove()
      : $(pre).remove();
  });

  $clone.find('table').each((_, tbl) => {
    const parsedTable = extractTableData(tbl, $);
    if (parsedTable) tables.push(parsedTable);
    $(tbl).remove();
  });

  $clone.find('ul, ol').each((_, list) => {
    $(list)
      .find('li')
      .each((__, li) => {
        const itemText = extractTextWithBreaks(li, $);
        if (itemText) bullets.push(itemText);
      });
    $(list).remove();
  });

  $clone.find('.wp-caption-text, figcaption, img').remove();

  const pNodes = $clone.find('p').toArray();
  if (pNodes.length > 0) {
    for (const p of pNodes) {
      let txt = extractTextWithBreaks(p, $);
      txt = txt.replace(/^(Explanation|Explain)\s*:\s*/i, '').trim();
      if (txt) paragraphs.push(txt);
    }
  } else {
    let txt = extractTextWithBreaks($clone, $);
    txt = txt.replace(/^(Explanation|Explain)\s*:\s*/i, '').trim();
    if (txt) paragraphs.push(txt);
  }

  const text = paragraphs.join('\n\n');
  if (!text && bullets.length === 0 && codeBlocks.length === 0 && images.length === 0 && tables.length === 0) {
    return null;
  }

  return {
    text,
    bullets,
    codeBlocks,
    tables,
    images,
  };
}

function normalizeTopLevelBlocks($, $root) {
  const blocks = [];
  const blockTags = new Set([
    'p',
    'ul',
    'ol',
    'div',
    'pre',
    'table',
    'figure',
    'blockquote',
    'h1',
    'h2',
    'h3',
    'h4',
    'h5',
    'h6',
    'hr',
  ]);

  let inlineBuffer = [];

  const flushInlineBuffer = () => {
    if (inlineBuffer.length === 0) return;
    const wrapper = $('<p class="__synthetic_p"></p>');
    for (const node of inlineBuffer) {
      wrapper.append($(node).clone());
    }
    inlineBuffer = [];
    if (cleanWhitespace(wrapper.text()) || wrapper.find('img').length > 0) {
      blocks.push(wrapper[0]);
    }
  };

  $root.contents().each((_, node) => {
    if (node.type === 'comment') return;
    if (node.type === 'text') {
      if (cleanWhitespace(node.data || '')) {
        inlineBuffer.push(node);
      }
      return;
    }
    if (node.type === 'tag') {
      const tag = node.tagName.toLowerCase();
      if (tag === 'br') {
        flushInlineBuffer();
        return;
      }
      if (blockTags.has(tag)) {
        flushInlineBuffer();
        blocks.push(node);
      } else {
        inlineBuffer.push(node);
      }
    }
  });
  flushInlineBuffer();

  return blocks;
}

function detectQuestionHeader(blockEl, $) {
  const tag = blockEl.tagName?.toLowerCase();
  if (tag !== 'p' && tag !== 'h4' && tag !== 'h5') return null;

  const fullText = extractTextWithBreaks(blockEl, $);
  if (!fullText) return null;

  const $el = $(blockEl);
  const firstStrong = $el.find('strong, b').first();
  if (!firstStrong.length) return null;

  const strongText = extractTextWithBreaks(firstStrong, $);
  const mFull = fullText.match(/^(\d+)\.\s+([\s\S]+)$/);
  const mStrong = strongText.match(/^(\d+)\.\s*([\s\S]*)$/);
  if (!mFull || !mStrong) return null;
  if (mFull[1] !== mStrong[1]) return null;

  return {
    number: parseInt(mFull[1], 10),
    promptText: cleanWhitespace(mFull[2]),
  };
}

export function parseCheckpointHtml(html, checkpointMeta) {
  const $ = cheerio.load(html);

  let $root = $('article .thecontent').first();
  if (!$root.length) $root = $('.thecontent').first();
  if (!$root.length) $root = $('article .entry-content').first();
  if (!$root.length) $root = $('main').first();
  if (!$root.length) $root = $('body').first();

  $root
    .find(
      [
        'script',
        'style',
        'noscript',
        'iframe',
        'ins',
        '.fs-iai',
        '[id^="div-gpt-ad"]',
        '.ca-copy-btn',
        '.cbc-code-bar',
        '.message_box.announce',
        '.sharedaddy',
        '.jp-relatedposts',
        '.yarpp-related',
        '.essb_links',
        '.post-tags',
        'form',
      ].join(', ')
    )
    .remove();

  const blocks = normalizeTopLevelBlocks($, $root);

  const rawQuestions = [];
  let current = null;

  const finalizeCurrent = () => {
    if (!current) return;
    rawQuestions.push(current);
    current = null;
  };

  for (const block of blocks) {
    const tag = block.tagName?.toLowerCase();
    const $block = $(block);

    if ((tag === 'h2' || tag === 'h3') && rawQuestions.length > 5) {
      const headingTxt = cleanWhitespace($block.text()).toLowerCase();
      if (
        headingTxt.includes('related') ||
        headingTxt.includes('leave a reply') ||
        headingTxt.includes('comment')
      ) {
        break;
      }
    }

    const qHeader = detectQuestionHeader(block, $);
    if (qHeader) {
      finalizeCurrent();
      current = {
        originalNumber: qHeader.number,
        headerPrompt: qHeader.promptText,
        extraParagraphElements: [],
        promptCodeBlocks: [],
        promptTables: [],
        images: extractImagesFromElement(block, $),
        candidateLists: [],
        explanationBoxes: [],
      };
      continue;
    }

    if (!current) continue;

    if (tag === 'div' && $block.hasClass('message_box')) {
      current.explanationBoxes.push(block);
      continue;
    }

    if (tag === 'pre' || (tag === 'div' && ($block.hasClass('cbc-code-wrapper') || $block.find('pre').length > 0))) {
      const preNodes = tag === 'pre' ? [block] : $block.find('pre').toArray();
      for (const pre of preNodes) {
        const code = cleanCodeText($(pre).text());
        if (code) current.promptCodeBlocks.push(code);
      }
      const imgs = extractImagesFromElement(block, $);
      current.images.push(...imgs);
      continue;
    }

    if (tag === 'table') {
      const tbl = extractTableData(block, $);
      if (tbl) current.promptTables.push(tbl);
      continue;
    }

    if (tag === 'ul' || tag === 'ol') {
      current.candidateLists.push(block);
      continue;
    }

    const imgs = extractImagesFromElement(block, $);
    if (imgs.length > 0) {
      current.images.push(...imgs);
    }

    if (tag === 'p') {
      const txt = extractTextWithBreaks(block, $);
      if (!txt) continue;
      if (/^(Explanation|Explain)\s*:/i.test(txt)) {
        current.explanationBoxes.push(block);
      } else if (!$block.hasClass('wp-caption-text')) {
        current.extraParagraphElements.push(block);
      }
    }
  }
  finalizeCurrent();

  const questions = rawQuestions.map((rq, index) => {
    const seq = index + 1;
    const qId = `${checkpointMeta.slug}-q${seq}`;

    const uniqueImages = [];
    const seenImg = new Set();
    for (const img of rq.images) {
      if (!seenImg.has(img.remoteSrc)) {
        seenImg.add(img.remoteSrc);
        uniqueImages.push(img);
      }
    }

    const promptParts = [rq.headerPrompt];
    const options = [];
    const correctOptionIds = [];

    if (rq.candidateLists.length > 0) {
      // Any extra <p> elements belong to prompt
      for (const pEl of rq.extraParagraphElements) {
        const pTxt = extractTextWithBreaks(pEl, $);
        if (pTxt) promptParts.push(pTxt);
      }

      let optionsListEl = null;
      if (rq.candidateLists.length === 1) {
        optionsListEl = rq.candidateLists[0];
      } else {
        for (let i = rq.candidateLists.length - 1; i >= 0; i--) {
          const listEl = rq.candidateLists[i];
          const hasCorrect = $(listEl)
            .children('li')
            .toArray()
            .some((li) => isOptionMarkedCorrect(li, $));
          if (hasCorrect) {
            optionsListEl = listEl;
            break;
          }
        }
        if (!optionsListEl) {
          optionsListEl = rq.candidateLists[rq.candidateLists.length - 1];
        }

        for (const listEl of rq.candidateLists) {
          if (listEl === optionsListEl) break;
          const bulletLines = $(listEl)
            .children('li')
            .toArray()
            .map((li) => `• ${extractTextWithBreaks(li, $)}`)
            .filter((line) => line.length > 2);
          if (bulletLines.length > 0) {
            promptParts.push(bulletLines.join('\n'));
          }
        }
      }

      $(optionsListEl)
        .children('li')
        .each((optIdx, li) => {
          const optId = `opt-${optIdx}`;
          const isCorrect = isOptionMarkedCorrect(li, $);
          const optImages = extractImagesFromElement(li, $);

          const $liClone = $(li).clone();
          $liClone.find('.ca-copy-btn, button, script, style, img').remove();
          let optText = extractTextWithBreaks($liClone, $);
          if (!optText && optImages.length > 0) {
            optText = `Option ${String.fromCharCode(65 + optIdx)}`;
          }

          if (optText || optImages.length > 0) {
            const optionObj = { id: optId, text: optText };
            if (optImages.length > 0) optionObj.image = optImages[0];
            options.push(optionObj);
            if (isCorrect) correctOptionIds.push(optId);
          }
        });
    } else if (rq.extraParagraphElements.length > 0) {
      // Fallback A: Multi-paragraph options where >=1 paragraph is red-highlighted (e.g. CP2 #49, CP3 #52)
      const hasRedParagraph = rq.extraParagraphElements.some((pEl) => isOptionMarkedCorrect(pEl, $));

      if (rq.extraParagraphElements.length >= 2 && hasRedParagraph) {
        rq.extraParagraphElements.forEach((pEl, optIdx) => {
          const optId = `opt-${optIdx}`;
          const optText = extractTextWithBreaks(pEl, $);
          if (optText) {
            options.push({ id: optId, text: optText });
            if (isOptionMarkedCorrect(pEl, $)) {
              correctOptionIds.push(optId);
            }
          }
        });
      } else if (
        rq.extraParagraphElements.length === 1 &&
        hasRedParagraph &&
        $(rq.extraParagraphElements[0]).find('br').length >= 2
      ) {
        // Fallback B: Single <p> with <br>-separated CLI options where 1+ lines are red (e.g. CP3 #54)
        const rawInnerHtml = $(rq.extraParagraphElements[0]).html() || '';
        const fragments = rawInnerHtml.split(/<br\s*\/?>/i);
        fragments.forEach((frag, optIdx) => {
          const $frag = cheerio.load(`<div class="__line">${frag}</div>`);
          const lineEl = $frag('.__line')[0];
          const lineText = cleanWhitespace($frag('.__line').text());
          if (lineText) {
            const optId = `opt-${optIdx}`;
            options.push({ id: optId, text: lineText });
            if (isOptionMarkedCorrect(lineEl, $frag)) {
              correctOptionIds.push(optId);
            }
          }
        });
      } else {
        for (const pEl of rq.extraParagraphElements) {
          const pTxt = extractTextWithBreaks(pEl, $);
          if (pTxt) promptParts.push(pTxt);
        }
      }
    }

    // Merge explanation boxes
    let explanation = null;
    for (const box of rq.explanationBoxes) {
      const parsed = parseExplanationBox(box, $);
      if (!parsed) continue;
      if (!explanation) {
        explanation = parsed;
      } else {
        if (parsed.text) {
          explanation.text = [explanation.text, parsed.text].filter(Boolean).join('\n\n');
        }
        explanation.bullets.push(...parsed.bullets);
        explanation.codeBlocks.push(...parsed.codeBlocks);
        explanation.tables.push(...parsed.tables);
        explanation.images.push(...parsed.images);
      }
    }

    // Special case: Ordering/Matching list without correct markers (e.g. CP3 #5)
    if (options.length > 0 && correctOptionIds.length === 0) {
      const solvedBullets = options.map((o, idx) => `${idx + 1}. ${o.text}`);
      const previewItems = options.map((o) => {
        const dashIdx = o.text.lastIndexOf(' - ');
        return dashIdx > 0 ? `• ${o.text.slice(0, dashIdx).trim()}` : `• ${o.text}`;
      });
      promptParts.push(previewItems.join('\n'));

      if (!explanation) {
        explanation = {
          text: 'Correct order / matching:',
          bullets: solvedBullets,
          codeBlocks: [],
          tables: [],
          images: [],
        };
      } else {
        explanation.bullets = [...solvedBullets, ...explanation.bullets];
      }
      options.length = 0;
    }

    const prompt = promptParts.filter(Boolean).join('\n\n');
    const chooseHint = parseChooseCount(prompt);

    let type = 'single';
    let requiredSelections = 1;

    if (options.length === 0 || correctOptionIds.length === 0) {
      type = 'matching';
      requiredSelections = 0;
    } else if (correctOptionIds.length > 1 || (chooseHint && chooseHint > 1)) {
      type = 'multiple';
      requiredSelections = correctOptionIds.length > 1 ? correctOptionIds.length : chooseHint;
    }

    return {
      id: qId,
      checkpointId: checkpointMeta.id,
      originalNumber: rq.originalNumber,
      sequenceNumber: seq,
      type,
      requiredSelections,
      prompt,
      promptCodeBlocks: rq.promptCodeBlocks,
      promptTables: rq.promptTables,
      images: uniqueImages,
      options,
      correctOptionIds,
      explanation,
    };
  });

  return {
    id: checkpointMeta.id,
    slug: checkpointMeta.slug,
    category: checkpointMeta.category || 'checkpoint',
    order: checkpointMeta.order,
    moduleRange: checkpointMeta.moduleRange,
    title: checkpointMeta.title,
    sourceUrl: checkpointMeta.sourceUrl,
    questionCount: questions.length,
    questions,
  };
}
