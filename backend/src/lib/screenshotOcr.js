import sharp from "sharp";
import { createWorker } from "tesseract.js";

function flattenBlocks(blocks = []) {
  return blocks
    .flatMap((block) => block.paragraphs ?? [])
    .flatMap((paragraph) => paragraph.lines ?? [])
    .flatMap((line) => line.words ?? [])
    .map((word) => {
      const bbox = word.bbox;

      if (
        !bbox ||
        !Number.isFinite(bbox.x0) ||
        !Number.isFinite(bbox.x1) ||
        !Number.isFinite(bbox.y0) ||
        !Number.isFinite(bbox.y1)
      ) {
        return null;
      }

      return {
        text: String(word.text ?? "").trim(),
        bbox,
        confidence: word.confidence,
        centerX: (bbox.x0 + bbox.x1) / 2,
        centerY: (bbox.y0 + bbox.y1) / 2,
      };
    })
    .filter((word) => word?.text);
}

function cleanToken(value) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function isVersus(word) {
  return ["vs", "v5", "vss", "v"].includes(cleanToken(word.text));
}

function isTeamCode(word) {
  return /^[a-z]{2,4}$/i.test(word.text) && !isVersus(word);
}

function looksLikeOdds(word, imageWidth) {
  const value = String(word.text ?? "")
    .trim()
    .replace(",", ".")
    .replace(/[^\d.]/g, "");

  return (
    word.centerX >= imageWidth * 0.34 &&
    /^\d{1,4}(?:\.\d{1,2})?$/.test(value)
  );
}

function groupWordsByRow(words, tolerance) {
  const sorted = [...words].sort(
    (a, b) => a.centerY - b.centerY || a.bbox.x0 - b.bbox.x0,
  );

  const rows = [];

  for (const word of sorted) {
    let row = rows.find(
      (candidate) => Math.abs(candidate.centerY - word.centerY) <= tolerance,
    );

    if (!row) {
      row = { centerY: word.centerY, words: [] };
      rows.push(row);
    }

    row.words.push(word);
    row.centerY =
      row.words.reduce((sum, item) => sum + item.centerY, 0) /
      row.words.length;
  }

  return rows;
}

function findCandidateRowCenters(words, imageWidth) {
  const tolerance = Math.max(30, imageWidth * 0.025);
  const rows = groupWordsByRow(words, tolerance);

  const centers = rows
    .map((row) => {
      const versus = row.words.find(isVersus);
      const oddsWords = row.words.filter((word) =>
        looksLikeOdds(word, imageWidth),
      );
      const teamCodes = row.words.filter(
        (word) => word.centerX < imageWidth * 0.34 && isTeamCode(word),
      );

      if (!versus && oddsWords.length < 2 && teamCodes.length < 2) {
        return null;
      }

      if (versus) return versus.centerY;

      if (oddsWords.length >= 2) {
        return (
          oddsWords.reduce((sum, word) => sum + word.centerY, 0) /
          oddsWords.length
        );
      }

      return row.centerY;
    })
    .filter(Number.isFinite)
    .sort((a, b) => a - b);

  const uniqueCenters = [];

  for (const center of centers) {
    if (uniqueCenters.every((saved) => Math.abs(saved - center) > 100)) {
      uniqueCenters.push(center);
    }
  }

  return uniqueCenters;
}

export async function readScreenshotText(imageBuffer) {
  if (!Buffer.isBuffer(imageBuffer)) {
    throw new TypeError("Screenshot must be provided as a buffer.");
  }

  let worker;

  try {
    const metadata = await sharp(imageBuffer).metadata();

    if (!metadata.width) {
      throw new Error("Could not read the screenshot dimensions.");
    }

    const targetWidth = Math.min(
      2400,
      Math.max(2000, Math.round(metadata.width * 3)),
    );

    const { data: preparedImage, info } = await sharp(imageBuffer)
      .rotate()
      .resize({ width: targetWidth })
      .greyscale()
      .normalize()
      .sharpen()
      .png()
      .toBuffer({ resolveWithObject: true });

    worker = await createWorker("eng");

    const fullResult = await worker.recognize(
      preparedImage,
      {},
      { blocks: true },
    );

    const fullWords = flattenBlocks(fullResult.data.blocks);
    const rowCenters = findCandidateRowCenters(fullWords, info.width);
    const rowReads = [];

    // Re-read each candidate fixture strip as a single line.
    await worker.setParameters({ tessedit_pageseg_mode: "7" });

    for (const centerY of rowCenters.slice(0, 16)) {
      const cropHeight = Math.min(160, info.height);
      const top = Math.max(
        0,
        Math.min(
          info.height - cropHeight,
          Math.round(centerY - cropHeight / 2),
        ),
      );

      const { data: rowImage, info: rowInfo } = await sharp(preparedImage)
        .extract({
          left: 0,
          top,
          width: info.width,
          height: cropHeight,
        })
        .resize({ width: Math.min(3200, Math.round(info.width * 1.5)) })
        .greyscale()
        .normalize()
        .sharpen()
        .png()
        .toBuffer({ resolveWithObject: true });

      const rowResult = await worker.recognize(
        rowImage,
        {},
        { blocks: true },
      );

      rowReads.push({
        sourceY: centerY,
        text: String(rowResult.data.text ?? "").trim(),
        confidence: rowResult.data.confidence,
        imageWidth: rowInfo.width,
        words: flattenBlocks(rowResult.data.blocks),
      });
    }

    const text = String(fullResult.data.text ?? "").trim();

    if (!text && rowReads.every((row) => row.words.length === 0)) {
      throw new Error("Could not read text from that screenshot.");
    }

    return {
      text,
      confidence: fullResult.data.confidence,
      imageWidth: info.width,
      words: fullWords,
      rowReads,
    };
  } finally {
    if (worker) {
      await worker.terminate();
    }
  }
}