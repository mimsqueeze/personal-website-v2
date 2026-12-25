#!/usr/bin/env node
/**
 * Sync curated MuseScore 4 (.mscz) scores into static website assets:
 *  - Seamless archival-paper (#f8f4e8) continuous SVG tiles (public/images/<tileDir>/)
 *  - MuseSounds MP3 playback exported from the untouched original .mscz (public/audio/)
 *  - Optional full-page engraved PDF for practice/printing (public/pdfs/)
 *  - Measure-calibrated playhead timelines written into src/data/scores.ts
 *
 * Usage:
 *   npm run sync-scores
 *   npm run sync-scores -- --only etude-1,slap-1
 *   npm run sync-scores -- --only racing-into-the-night --no-audio
 */

import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import zlib from "node:zlib";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");
const manifestPath = path.join(__dirname, "scores-manifest.json");
const publicDir = path.join(repoRoot, "public");
const scoresTsPath = path.join(repoRoot, "src", "data", "scores.ts");

// ---------------------------------------------------------------------------
// Minimal dependency-free ZIP reader/writer for .mscz archives
// ---------------------------------------------------------------------------

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = (c & 1) ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[i] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function readZip(buf) {
  // Locate End of Central Directory (0x06054b50)
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd === -1) throw new Error("Invalid .mscz archive: EOCD not found");

  const entryCount = buf.readUInt16LE(eocd + 10);
  let offset = buf.readUInt32LE(eocd + 16);
  const entries = new Map();

  for (let i = 0; i < entryCount; i++) {
    if (buf.readUInt32LE(offset) !== 0x02014b50) {
      throw new Error("Invalid .mscz archive: bad central directory signature");
    }
    const method = buf.readUInt16LE(offset + 10);
    const compSize = buf.readUInt32LE(offset + 20);
    const nameLen = buf.readUInt16LE(offset + 28);
    const extraLen = buf.readUInt16LE(offset + 30);
    const commentLen = buf.readUInt16LE(offset + 32);
    const localHeaderOffset = buf.readUInt32LE(offset + 42);
    const name = buf.subarray(offset + 46, offset + 46 + nameLen).toString("utf8");

    const lhNameLen = buf.readUInt16LE(localHeaderOffset + 26);
    const lhExtraLen = buf.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + lhNameLen + lhExtraLen;
    const raw = buf.subarray(dataStart, dataStart + compSize);

    let data;
    if (method === 0) data = Buffer.from(raw);
    else if (method === 8) data = zlib.inflateRawSync(raw);
    else throw new Error(`Unsupported ZIP compression method ${method} for ${name}`);

    entries.set(name, data);
    offset += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

function writeZip(entries) {
  const localParts = [];
  const centralParts = [];
  let localOffset = 0;

  for (const [name, data] of entries.entries()) {
    const nameBuf = Buffer.from(name, "utf8");
    const raw = Buffer.isBuffer(data) ? data : Buffer.from(data);
    const comp = zlib.deflateRawSync(raw);
    const crc = crc32(raw);

    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0);
    lh.writeUInt16LE(20, 4);
    lh.writeUInt16LE(0, 6);
    lh.writeUInt16LE(8, 8);
    lh.writeUInt16LE(0, 10);
    lh.writeUInt16LE(0, 12);
    lh.writeUInt32LE(crc, 14);
    lh.writeUInt32LE(comp.length, 18);
    lh.writeUInt32LE(raw.length, 22);
    lh.writeUInt16LE(nameBuf.length, 26);
    lh.writeUInt16LE(0, 28);
    localParts.push(lh, nameBuf, comp);

    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0);
    ch.writeUInt16LE(20, 4);
    ch.writeUInt16LE(20, 6);
    ch.writeUInt16LE(0, 8);
    ch.writeUInt16LE(8, 10);
    ch.writeUInt16LE(0, 12);
    ch.writeUInt16LE(0, 14);
    ch.writeUInt32LE(crc, 16);
    ch.writeUInt32LE(comp.length, 20);
    ch.writeUInt32LE(raw.length, 24);
    ch.writeUInt16LE(nameBuf.length, 28);
    ch.writeUInt16LE(0, 30);
    ch.writeUInt16LE(0, 32);
    ch.writeUInt16LE(0, 34);
    ch.writeUInt16LE(0, 36);
    ch.writeUInt32LE(0, 38);
    ch.writeUInt32LE(localOffset, 42);
    centralParts.push(ch, nameBuf);

    localOffset += lh.length + nameBuf.length + comp.length;
  }

  const centralBuf = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.size, 8);
  eocd.writeUInt16LE(entries.size, 10);
  eocd.writeUInt32LE(centralBuf.length, 12);
  eocd.writeUInt32LE(localOffset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralBuf, eocd]);
}

// ---------------------------------------------------------------------------
// Locate MuseScore 4 binary & scores directory (portable, no hardcoded user)
// ---------------------------------------------------------------------------

async function findMuseScoreBin() {
  const candidates = [
    process.env.MUSESCORE_BIN,
    "C:\\Program Files\\MuseScore 4\\bin\\MuseScore4.exe",
    "C:\\Program Files\\MuseScore 4\\bin\\MuseScore.exe",
    "/Applications/MuseScore 4.app/Contents/MacOS/mscore",
    "/usr/bin/mscore4",
    "/usr/bin/mscore",
  ].filter(Boolean);

  for (const c of candidates) {
    try {
      await fs.access(c);
      return c;
    } catch {
      // keep trying
    }
  }
  throw new Error(
    "Could not locate MuseScore 4 binary. Set MUSESCORE_BIN env var to MuseScore4.exe.",
  );
}

async function resolveScorePath(sourceFile) {
  if (path.isAbsolute(sourceFile)) return sourceFile;
  const bases = [
    process.env.MUSESCORE_SCORES_DIR,
    path.join(os.homedir(), "OneDrive", "Documents", "MuseScore4", "Scores"),
    path.join(os.homedir(), "Documents", "MuseScore4", "Scores"),
  ].filter(Boolean);

  for (const base of bases) {
    const candidate = path.join(base, sourceFile);
    try {
      await fs.access(candidate);
      return candidate;
    } catch {
      // try next base
    }
  }
  throw new Error(
    `Could not find "${sourceFile}" in ${bases.join(" or ")}. Set MUSESCORE_SCORES_DIR if needed.`,
  );
}

// ---------------------------------------------------------------------------
// Continuous panoramic visual .mscx transformer (preserves <Tempo> mixed text
// and strips invisible artificial-harmonic helper voices while keeping dynamics)
// ---------------------------------------------------------------------------

function cleanHarmonicMeasure(measureXml) {
  if (!measureXml.includes("<head>diamond</head>") && !measureXml.includes("<visible>0</visible>")) {
    return measureXml;
  }

  // Step A: Remove invisible sounding notes embedded in a chord alongside visible notes
  let out = measureXml.replace(/<Chord>[\s\S]*?<\/Chord>/g, (chordXml) => {
    const notes = chordXml.match(/<Note>[\s\S]*?<\/Note>/g) || [];
    const hasVisible = notes.some((n) => !n.includes("<visible>0</visible>"));
    if (!hasVisible) return chordXml;
    return chordXml.replace(/<Note>[\s\S]*?<\/Note>/g, (n) =>
      n.includes("<visible>0</visible>") ? "" : n,
    );
  });

  // Step B: If multiple voices exist in a diamond-harmonic measure, strip helper voices
  // while preserving any Dynamic / HairPin / StaffText / Expression inside them.
  if (out.includes("<head>diamond</head>")) {
    const voices = [...out.matchAll(/<voice>([\s\S]*?)<\/voice>/g)].map((m) => ({
      full: m[0],
      inner: m[1],
    }));
    if (voices.length > 1) {
      const diamondIdx = voices.findIndex((v) => v.inner.includes("<head>diamond</head>"));
      if (diamondIdx !== -1) {
        const preserved = [];
        const keep = voices.map((v, vi) => {
          if (vi === diamondIdx) return true;
          const chords = v.inner.match(/<Chord>[\s\S]*?<\/Chord>/g) || [];
          const isEmpty = chords.length === 0;
          const notes = chords.flatMap((c) => c.match(/<Note>[\s\S]*?<\/Note>/g) || []);
          const anyInvis = notes.some((n) => n.includes("<visible>0</visible>"));
          const allHigh =
            notes.length > 0 &&
            notes.every((n) => Number(n.match(/<pitch>(\d+)<\/pitch>/)?.[1] ?? 0) >= 74);

          if (isEmpty || anyInvis || allHigh) {
            for (const tag of ["Dynamic", "StaffText", "Expression"]) {
              for (const m of v.inner.matchAll(new RegExp(`<${tag}>[\\s\\S]*?<\\/${tag}>`, "g"))) {
                preserved.push(m[0]);
              }
            }
            for (const m of v.inner.matchAll(/<Spanner type="HairPin">[\s\S]*?<\/Spanner>/g)) {
              preserved.push(m[0]);
            }
            return false;
          }
          return true;
        });

        let vCounter = 0;
        out = out.replace(/<voice>[\s\S]*?<\/voice>/g, (match) => {
          const idx = vCounter++;
          if (!keep[idx]) return "";
          if (idx === diamondIdx && preserved.length > 0) {
            return match.replace("<voice>", `<voice>\n${preserved.join("\n")}`);
          }
          return match;
        });
      }
    }
  }

  return out;
}

function buildContinuousVisualMscx(rawMscx, { hideInstrumentNames = false } = {}) {
  // Count staves & max measures
  const staffMatches = [...rawMscx.matchAll(/<Staff id="\d+">[\s\S]*?<\/Staff>/g)];
  const staffCount = Math.max(1, staffMatches.length);
  let measureCount = 0;
  for (const s of staffMatches) {
    const count = (s[0].match(/<Measure\b/g) || []).length;
    if (count > measureCount) measureCount = count;
  }

  // Strip VBox title header, manual LayoutBreaks, and harmonic helper voices
  let mscx = rawMscx
    .replace(/<VBox>[\s\S]*?<\/VBox>/g, "")
    .replace(/<LayoutBreak>[\s\S]*?<\/LayoutBreak>/g, "")
    .replace(/<Measure\b[^>]*>[\s\S]*?<\/Measure>/g, cleanHarmonicMeasure);

  if (hideInstrumentNames) {
    mscx = mscx
      .replace(/<longName>[\s\S]*?<\/longName>/g, "")
      .replace(/<shortName>[\s\S]*?<\/shortName>/g, "");
  }

  const widthInches = Math.max(11, Math.min(420, measureCount * 1.7 + 2.5));
  const heightInches = Math.max(4.6, 2.2 + staffCount * 1.55);

  const overrides = {
    pageWidth: widthInches.toFixed(2),
    pageHeight: heightInches.toFixed(2),
    pagePrintableWidth: (widthInches - 0.8).toFixed(2),
    pageEvenLeftMargin: "0.4",
    pageOddLeftMargin: "0.4",
    pageEvenTopMargin: "0.35",
    pageEvenBottomMargin: "0.35",
    pageOddTopMargin: "0.35",
    pageOddBottomMargin: "0.35",
    lastSystemFillLimit: "0",
  };

  const styleBlock = Object.entries(overrides)
    .map(([k, v]) => `<${k}>${v}</${k}>`)
    .join("");

  if (/<Style>[\s\S]*?<\/Style>/.test(mscx)) {
    mscx = mscx.replace(/<Style>([\s\S]*?)<\/Style>/, (_, inner) => {
      let next = inner;
      for (const [k, v] of Object.entries(overrides)) {
        const re = new RegExp(`<${k}>[^<]*<\\/${k}>`);
        next = re.test(next) ? next.replace(re, `<${k}>${v}</${k}>`) : `${next}<${k}>${v}</${k}>`;
      }
      return `<Style>${next}</Style>`;
    });
  } else {
    mscx = mscx.replace(/<Score>/, `<Score><Style>${styleBlock}</Style>`);
  }

  return mscx;
}

// ---------------------------------------------------------------------------
// SVG slicing (matrix-aware for grace notes/arpeggios + <defs> safe for tabs)
// ---------------------------------------------------------------------------

function getElementXBounds(el) {
  let a = 1,
    c = 0,
    e = 0;
  let hasMatrix = false;
  const tm = el.match(/transform="matrix\(([^)]+)\)"/);
  if (tm) {
    const nums = tm[1].split(/[,\s]+/).map(Number);
    if (nums.length === 6 && nums.every(Number.isFinite)) {
      a = nums[0];
      c = nums[2];
      e = nums[4];
      hasMatrix = true;
    }
  }

  let minX = Infinity;
  let maxX = -Infinity;
  const pushPt = (x, y) => {
    const wx = hasMatrix ? a * x + c * y + e : x;
    if (Number.isFinite(wx)) {
      if (wx < minX) minX = wx;
      if (wx > maxX) maxX = wx;
    }
  };

  const pts = el.match(/points="([^"]+)"/);
  if (pts) {
    for (const pair of pts[1].trim().split(/\s+/)) {
      const [x, y] = pair.split(",").map(Number);
      pushPt(x, y);
    }
    if (minX <= maxX) return [minX, maxX];
  }

  const dAttr = el.match(/\bd="([^"]+)"/);
  if (dAttr) {
    for (const m of dAttr[1].matchAll(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g)) {
      pushPt(parseFloat(m[1]), parseFloat(m[2]));
    }
    if (minX <= maxX) return [minX, maxX];
  }

  if (hasMatrix) return [e - 300, e + 300];
  return [-Infinity, Infinity];
}

function compactElementPreservingMatrix(el) {
  return el
    .replace(
      /\b(d|points)="([^"]+)"/g,
      (_, attr, val) => `${attr}="${val.replace(/(\d+\.\d)\d+/g, "$1")}"`,
    )
    .replace(/\s+/g, " ");
}

async function processSvgAndMpos({ rawSvg, mposText, numTiles, pxH, tileDir }) {
  const staffLines = [...rawSvg.matchAll(/class="StaffLines"[^>]*points="([^"]+)"/g)].map((m) => {
    const pts = m[1].trim().split(/\s+/).map((p) => p.split(",").map(Number));
    return { x1: pts[0][0], x2: pts[pts.length - 1][0], y: pts[0][1] };
  });
  const svgMinX = Math.min(...staffLines.map((l) => l.x1));
  const svgMaxX = Math.max(...staffLines.map((l) => l.x2));
  const svgMinY = Math.min(...staffLines.map((l) => l.y));
  const svgMaxY = Math.max(...staffLines.map((l) => l.y));

  const elements = new Map();
  for (const m of mposText.matchAll(
    /<element\s+id="(\d+)"\s+x="([^"]+)"\s+y="([^"]+)"\s+sx="([^"]+)"\s+sy="([^"]+)"\s+page="(\d+)"/g,
  )) {
    elements.set(Number(m[1]), { id: Number(m[1]), x: Number(m[2]), sx: Number(m[4]) });
  }
  const events = [];
  for (const m of mposText.matchAll(/<event\s+elid="(\d+)"\s+position="([^"]+)"/g)) {
    events.push({ elid: Number(m[1]), tMs: Number(m[2]) });
  }

  const elArr = [...elements.values()];
  const mposMinX = Math.min(...elArr.map((e) => e.x));
  const mposMaxX = Math.max(...elArr.map((e) => e.x + e.sx));
  const scale = (mposMaxX - mposMinX) / (svgMaxX - svgMinX);

  const hasDefs = rawSvg.includes("<defs>");
  const leftPad = hasDefs ? 500 : 1350;
  const cropX = Math.max(0, Math.floor(svgMinX - leftPad));
  const cropY = Math.max(0, Math.round(svgMinY - 580));
  const cropH = Math.round(svgMaxY - cropY + 700);
  const rawCropW = Math.round(svgMaxX - cropX + 520);

  const tileOutDir = path.join(publicDir, "images", tileDir);
  await fs.rm(tileOutDir, { recursive: true, force: true });
  await fs.mkdir(tileOutDir, { recursive: true });

  let tiles = [];
  let pxW = 0;
  let totalSvgW = 0;

  if (numTiles === 1 || hasDefs) {
    // Keep full SVG intact (preserves Tablature <defs><clipPath> fret cutouts!)
    const effectiveTiles = hasDefs && rawCropW > 70000 ? Math.max(2, numTiles) : 1;
    if (effectiveTiles === 1) {
      pxW = Math.max(300, Math.round((rawCropW / cropH) * pxH));
      totalSvgW = (pxW * cropH) / pxH;
      const cleanSvg = rawSvg
        .replace(/(<path[^>]*fill=")#ffffff("[^>]*\/>)/i, "$1#f8f4e8$2")
        .replace(/viewBox="[^"]+"/, `viewBox="${cropX} ${cropY} ${totalSvgW.toFixed(1)} ${cropH}"`)
        .replace(/width="[^"]+"/, `width="${pxW}"`)
        .replace(/height="[^"]+"/, `height="${pxH}"`)
        .replace(
          /\b(d|points)="([^"]+)"/g,
          (_, attr, val) => `${attr}="${val.replace(/(\d+\.\d)\d+/g, "$1")}"`,
        );
      await fs.writeFile(path.join(tileOutDir, "tile-1.svg"), cleanSvg, "utf8");
      tiles = [`/images/${tileDir}/tile-1.svg`];
    } else {
      // Multi-tile with <defs> preserved in each tile
      const defsMatch = rawSvg.match(/<defs>[\s\S]*?<\/defs>/);
      const defsStr = defsMatch ? defsMatch[0] : "";
      const bodyWithoutDefs = rawSvg.replace(/<defs>[\s\S]*?<\/defs>/g, "");
      const approxTileW = Math.ceil(rawCropW / effectiveTiles);
      pxW = Math.max(200, Math.round((approxTileW / cropH) * pxH));
      const exactTileW = (pxW * cropH) / pxH;
      totalSvgW = exactTileW * effectiveTiles;

      const svgOpenEnd = bodyWithoutDefs.indexOf(">", bodyWithoutDefs.indexOf("<svg")) + 1;
      const svgClose = bodyWithoutDefs.lastIndexOf("</svg>");
      const inner = bodyWithoutDefs.slice(svgOpenEnd, svgClose);
      const elemRegex = /<(?:path|polyline|line|rect|polygon|circle|ellipse)\b[^>]*\/>/g;
      const contentElems = [...inner.matchAll(elemRegex)]
        .map((m) => m[0])
        .filter((el) => !/fill="#ffffff"/i.test(el));
      const parsed = contentElems.map((el) => {
        const [minX, maxX] = getElementXBounds(el);
        return { compact: compactElementPreservingMatrix(el), minX, maxX };
      });

      for (let i = 0; i < effectiveTiles; i++) {
        const x0 = cropX + i * exactTileW;
        const x1 = x0 + exactTileW;
        const tileElems = parsed
          .filter((p) => p.maxX >= x0 - 280 && p.minX <= x1 + 280)
          .map((p) => p.compact)
          .join("");
        const tileSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0.toFixed(1)} ${cropY} ${exactTileW.toFixed(1)} ${cropH}" width="${pxW}" height="${pxH}"><rect x="${x0.toFixed(1)}" y="${cropY}" width="${exactTileW.toFixed(1)}" height="${cropH}" fill="#f8f4e8"/>${defsStr}${tileElems}</svg>`;
        const fname = `tile-${i + 1}.svg`;
        await fs.writeFile(path.join(tileOutDir, fname), tileSvg, "utf8");
        tiles.push(`/images/${tileDir}/${fname}`);
      }
    }
  } else {
    const approxTileW = Math.ceil(rawCropW / numTiles);
    pxW = Math.max(200, Math.round((approxTileW / cropH) * pxH));
    const exactTileW = (pxW * cropH) / pxH;
    totalSvgW = exactTileW * numTiles;

    const svgOpenEnd = rawSvg.indexOf(">", rawSvg.indexOf("<svg")) + 1;
    const svgClose = rawSvg.lastIndexOf("</svg>");
    const inner = rawSvg.slice(svgOpenEnd, svgClose);
    const elemRegex = /<(?:path|polyline|line|rect|polygon|circle|ellipse)\b[^>]*\/>/g;
    const contentElems = [...inner.matchAll(elemRegex)]
      .map((m) => m[0])
      .filter((el) => !/fill="#ffffff"/i.test(el));
    const parsed = contentElems.map((el) => {
      const [minX, maxX] = getElementXBounds(el);
      return { compact: compactElementPreservingMatrix(el), minX, maxX };
    });

    for (let i = 0; i < numTiles; i++) {
      const x0 = cropX + i * exactTileW;
      const x1 = x0 + exactTileW;
      const tileElems = parsed
        .filter((p) => p.maxX >= x0 - 280 && p.minX <= x1 + 280)
        .map((p) => p.compact)
        .join("");
      const tileSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0.toFixed(1)} ${cropY} ${exactTileW.toFixed(1)} ${cropH}" width="${pxW}" height="${pxH}"><rect x="${x0.toFixed(1)}" y="${cropY}" width="${exactTileW.toFixed(1)}" height="${cropH}" fill="#f8f4e8"/>${tileElems}</svg>`;
      const fname = `tile-${i + 1}.svg`;
      await fs.writeFile(path.join(tileOutDir, fname), tileSvg, "utf8");
      tiles.push(`/images/${tileDir}/${fname}`);
    }
  }

  const timeline = events.map((ev, i) => {
    const el = elements.get(ev.elid);
    const nextEv = events[i + 1];
    const prevEv = events[i - 1];
    const lastDurMs = prevEv ? ev.tMs - prevEv.tMs : 2000;
    const tStart = +(ev.tMs / 1000).toFixed(3);
    const tEnd = +((nextEv ? nextEv.tMs : ev.tMs + lastDurMs) / 1000).toFixed(3);
    const svgX0 = el.x / scale;
    const svgX1 = (el.x + el.sx) / scale;
    const adjX0 = ev.elid === 0 ? svgX0 + (svgX1 - svgX0) * (hasDefs ? 0.25 : 0.28) : svgX0;
    const x0 = +((adjX0 - cropX) / totalSvgW).toFixed(6);
    const x1 = +((svgX1 - cropX) / totalSvgW).toFixed(6);
    return [ev.elid + 1, tStart, tEnd, x0, x1];
  });

  return { tiles, tileWidth: pxW, tileHeight: pxH, measureCount: elements.size, timeline };
}

// ---------------------------------------------------------------------------
// Load existing exported data so --only updates only targeted entries
// ---------------------------------------------------------------------------

async function loadExistingDataById() {
  const map = new Map();
  try {
    const src = await fs.readFile(scoresTsPath, "utf8");
    for (const exportName of ["arrangedScores", "bassExercises", "bassTranscriptions"]) {
      const m = src.match(
        new RegExp(`export const ${exportName}:\\s*readonly ScorePreviewItem\\[\\]\\s*=\\s*(\\[[\\s\\S]*?\\]);`),
      );
      if (m) {
        const arr = JSON.parse(m[1]);
        for (const item of arr) map.set(item.id, item);
      }
    }
  } catch {
    // First run or different shape
  }
  return map;
}

// ---------------------------------------------------------------------------
// Main CLI
// ---------------------------------------------------------------------------

const args = process.argv.slice(2);
const onlyIdx = args.indexOf("--only");
const onlySet =
  onlyIdx !== -1 && args[onlyIdx + 1]
    ? new Set(args[onlyIdx + 1].split(",").map((s) => s.trim()).filter(Boolean))
    : null;
const skipAudio = args.includes("--no-audio");

const manifest = JSON.parse(await fs.readFile(manifestPath, "utf8"));
const existingById = await loadExistingDataById();
const msBin = await findMuseScoreBin();

await fs.mkdir(path.join(publicDir, "audio"), { recursive: true });
await fs.mkdir(path.join(publicDir, "pdfs"), { recursive: true });

const tmpBase = await fs.mkdtemp(path.join(os.tmpdir(), "ms-sync-"));
const outItems = [];

try {
  for (const entry of manifest.scores) {
    const shouldExport = !onlySet || onlySet.has(entry.id) || !existingById.has(entry.id);
    const prev = existingById.get(entry.id);

    let generated = prev
      ? {
          tiles: prev.tiles,
          tileWidth: prev.tileWidth,
          tileHeight: prev.tileHeight,
          measureCount: prev.measureCount,
          timeline: prev.timeline,
        }
      : null;

    if (shouldExport) {
      const origPath = await resolveScorePath(entry.sourceFile);
      console.log(`\nExporting ${entry.id} from ${entry.sourceFile}...`);

      const workDir = path.join(tmpBase, entry.id);
      await fs.mkdir(workDir, { recursive: true });

      const zipEntries = readZip(await fs.readFile(origPath));
      const mscxKey = [...zipEntries.keys()].find((k) => k.endsWith(".mscx") && !k.includes("/"));
      if (!mscxKey) throw new Error(`No primary .mscx found inside ${origPath}`);

      const origMscx = zipEntries.get(mscxKey).toString("utf8");
      const visualMscx = buildContinuousVisualMscx(origMscx, {
        hideInstrumentNames: Boolean(entry.hideInstrumentNames),
      });

      const visualZip = new Map(zipEntries);
      visualZip.set(mscxKey, Buffer.from(visualMscx, "utf8"));

      const tempMscz = path.join(workDir, `${entry.id}-continuous.mscz`);
      const svgOut = path.join(workDir, `${entry.id}.svg`);
      const mposOut = path.join(workDir, `${entry.id}.mpos`);
      const jobPath = path.join(workDir, "job.json");

      await fs.writeFile(tempMscz, writeZip(visualZip));

      const jobs = [{ in: tempMscz, out: [svgOut, mposOut] }];
      if (entry.exportPdf) {
        const pdfDest = path.join(publicDir, "pdfs", `${entry.id}.pdf`);
        jobs.push({ in: origPath, out: [pdfDest] });
      }
      await fs.writeFile(jobPath, JSON.stringify(jobs, null, 2), "utf8");

      // Fast silent batch for SVG + MPOS (+ PDF)
      await execFileAsync(msBin, ["-j", jobPath], {
        env: { ...process.env, MUSESAMPLER_PATH: "disabled" },
        timeout: 120000,
      });

      const svgFiles = (await fs.readdir(workDir)).filter((f) => f.endsWith(".svg")).sort();
      if (svgFiles.length !== 1) {
        throw new Error(`${entry.id}: expected 1 continuous SVG page, got ${svgFiles.length}`);
      }
      const rawSvg = await fs.readFile(path.join(workDir, svgFiles[0]), "utf8");
      const mposText = await fs.readFile(mposOut, "utf8");

      generated = await processSvgAndMpos({
        rawSvg,
        mposText,
        numTiles: entry.numTiles ?? 1,
        pxH: entry.pxH ?? 320,
        tileDir: entry.tileDir,
      });

      // Audio export from untouched original .mscz with MuseSounds enabled
      const mp3Dest = path.join(publicDir, "audio", entry.audioFile);
      let needAudio = !skipAudio;
      if (needAudio && onlySet && !onlySet.has(entry.id)) {
        try {
          await fs.access(mp3Dest);
          needAudio = false;
        } catch {
          needAudio = true;
        }
      }
      if (needAudio) {
        const t0 = Date.now();
        await execFileAsync(msBin, ["-b", "128", "-o", mp3Dest, origPath], { timeout: 300000 });
        const st = await fs.stat(mp3Dest);
        console.log(
          `  MP3: ${entry.audioFile} (${Math.round(st.size / 1024)} KB in ${((Date.now() - t0) / 1000).toFixed(1)}s)`,
        );
      }

      console.log(
        `  SVG: ${generated.tiles.length} tile(s) (${generated.tileWidth}x${generated.tileHeight}), ${generated.measureCount} measures${entry.exportPdf ? `, PDF exported` : ""}`,
      );
    }

    if (!generated) {
      throw new Error(`Missing generated data for ${entry.id}. Re-run without --only.`);
    }

    outItems.push({
      collection: entry.collection,
      item: {
        id: entry.id,
        title: entry.title,
        shortTitle: entry.shortTitle,
        sourceWork: entry.sourceWork,
        ensemble: entry.ensemble,
        measureCount: generated.measureCount,
        ...(entry.tags?.length ? { tags: entry.tags } : {}),
        ...(entry.notes ? { notes: entry.notes } : {}),
        ...(entry.musescoreUrl ? { musescoreUrl: entry.musescoreUrl } : {}),
        ...(entry.exportPdf ? { pdfUrl: `/pdfs/${entry.id}.pdf` } : {}),
        youtubeLinks: entry.youtubeLinks ?? [],
        audioSrc: `/audio/${entry.audioFile}`,
        tileWidth: generated.tileWidth,
        tileHeight: generated.tileHeight,
        viewportHeight: entry.viewportHeight,
        tiles: generated.tiles,
        timeline: generated.timeline,
      },
    });
  }
} finally {
  await fs.rm(tmpBase, { recursive: true, force: true });
}

const arrangedScores = outItems.filter((x) => x.collection === "arrangements").map((x) => x.item);
const bassExercises = outItems.filter((x) => x.collection === "bass-exercises").map((x) => x.item);
const bassTranscriptions = outItems
  .filter((x) => x.collection === "bass-transcriptions")
  .map((x) => x.item);

const tsContent = `// Auto-generated by \`npm run sync-scores\` from scripts/scores-manifest.json
// Tuple format: [measureNumber, startSec, endSec, x0Frac, x1Frac]
export type ScoreMeasureTiming = readonly [number, number, number, number, number];

export interface ScoreReferenceLink {
  label: string;
  url: string;
}

export interface ScorePreviewItem {
  id: string;
  title: string;
  shortTitle: string;
  sourceWork: string;
  ensemble: string;
  measureCount: number;
  tags?: readonly string[];
  notes?: string;
  musescoreUrl?: string;
  pdfUrl?: string;
  youtubeLinks: readonly ScoreReferenceLink[];
  audioSrc: string;
  tileWidth: number;
  tileHeight: number;
  viewportHeight: number;
  tiles: readonly string[];
  timeline: readonly ScoreMeasureTiming[];
}

export const arrangedScores: readonly ScorePreviewItem[] = ${JSON.stringify(arrangedScores, null, 2)};

export const bassExercises: readonly ScorePreviewItem[] = ${JSON.stringify(bassExercises, null, 2)};

export const bassTranscriptions: readonly ScorePreviewItem[] = ${JSON.stringify(bassTranscriptions, null, 2)};
`;

await fs.writeFile(scoresTsPath, tsContent, "utf8");
console.log(
  `\nUpdated src/data/scores.ts (${arrangedScores.length} arrangements, ${bassExercises.length} bass exercises, ${bassTranscriptions.length} bass transcriptions).`,
);
