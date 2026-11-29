// make.fun news-image-20261128 — "THE WORLD"
// One image summing up the world's news of Saturday 28 November 2026.
// Node 22 stdlib only. No network. Deterministic: two runs, same bytes.
// Writes /output/entry.png (1024x1024, <=1 MiB) and /output/dossier.json.

import { writeFileSync, mkdirSync } from "node:fs";
import { deflateSync } from "node:zlib";

const W = 1024;
const H = 1024;

// ---- palette (flat newspaper tones) ----
const PAPER = [246, 241, 231];
const INK = [28, 25, 23];
const MUTED = [107, 100, 90];
const RED = [168, 35, 26];
const BLUE = [31, 58, 95];
const SKY = [216, 228, 236];
const MOUNTAIN = [150, 164, 178];
const GROUND = [201, 191, 169];
const WALL = [232, 220, 195];
const ROOF = [122, 74, 43];
const SMOKE = [138, 138, 134];
const BLAST = [232, 106, 28];
const BLAST_CORE = [242, 169, 59];
const WHITE = [255, 255, 255];
const DARK = [38, 44, 54];

// ---- 5x7 bitmap font (fresh letterforms, uppercase + digits + punctuation) ----
// Each glyph is 7 rows of 5 cells; '#' = ink, '.' = empty.
const FONT: Record<string, string[]> = {
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  B: ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
  C: [".####", "#....", "#....", "#....", "#....", "#....", ".####"],
  D: ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  F: ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
  G: [".####", "#....", "#....", "#.###", "#...#", "#...#", ".###."],
  H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  I: [".###.", "..#..", "..#..", "..#..", "..#..", "..#..", ".###."],
  J: ["..###", "...#.", "...#.", "...#.", "...#.", "#..#.", ".##.."],
  K: ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
  L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
  M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
  N: ["#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#", "#...#"],
  O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  P: ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
  Q: [".###.", "#...#", "#...#", "#...#", "#.#.#", "#..#.", ".##.#"],
  R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
  S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
  T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  U: ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  V: ["#...#", "#...#", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
  W: ["#...#", "#...#", "#...#", "#.#.#", "#.#.#", "##.##", "#...#"],
  X: ["#...#", "#...#", ".#.#.", "..#..", ".#.#.", "#...#", "#...#"],
  Y: ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."],
  Z: ["#####", "....#", "...#.", "..#..", ".#...", "#....", "#####"],
  "0": [".###.", "#...#", "#..##", "#.#.#", "##..#", "#...#", ".###."],
  "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
  "2": [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
  "3": ["####.", "....#", "....#", ".###.", "....#", "....#", "####."],
  "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
  "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
  "6": [".###.", "#....", "#....", "####.", "#...#", "#...#", ".###."],
  "7": ["#####", "....#", "...#.", "..#..", "..#..", "..#..", "..#.."],
  "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
  "9": [".###.", "#...#", "#...#", ".####", "....#", "....#", ".###."],
  " ": [".....", ".....", ".....", ".....", ".....", ".....", "....."],
  ".": [".....", ".....", ".....", ".....", ".....", ".##..", ".##.."],
  ",": [".....", ".....", ".....", ".....", ".##..", ".##..", ".#..."],
  ":": [".....", ".##..", ".##..", ".....", ".##..", ".##..", "....."],
  ";": [".....", ".##..", ".##..", ".....", ".##..", ".##..", ".#..."],
  "!": ["..#..", "..#..", "..#..", "..#..", "..#..", ".....", "..#.."],
  "?": [".###.", "#...#", "....#", "...#.", "..#..", ".....", "..#.."],
  "-": [".....", ".....", ".....", "#####", ".....", ".....", "....."],
  "'": ["..#..", "..#..", ".....", ".....", ".....", ".....", "....."],
  '"': [".#.#.", ".#.#.", ".....", ".....", ".....", ".....", "....."],
  "(": ["...#.", "..#..", ".#...", ".#...", ".#...", "..#..", "...#."],
  ")": [".#...", "..#..", "...#.", "...#.", "...#.", "..#..", ".#..."],
  "/": ["....#", "....#", "...#.", "...#.", "..#..", ".#...", "#...."],
  "%": ["#...#", "#..#.", "...#.", "..#..", ".#...", "#..#.", "#...#"],
  "$": ["..#..", ".####", "#.#..", ".###.", "..#.#", "####.", "..#.."],
  "&": [".##..", "#..#.", "#.#..", ".#...", "#.#.#", "#..#.", ".##.#"],
  "+": [".....", "..#..", "..#..", "#####", "..#..", "..#..", "....."],
  "=": [".....", ".....", "#####", ".....", "#####", ".....", "....."],
  "\u2022": [".....", ".....", ".###.", ".###.", ".###.", ".....", "....."],
  "\u00b7": [".....", ".....", ".....", ".###.", ".....", ".....", "....."],
};

function textWidth(text: string, scale: number): number {
  return text.length * 6 * scale - scale;
}

// ---- canvas ----
class Canvas {
  buf: Uint8Array;
  constructor() {
    this.buf = new Uint8Array(W * H * 3);
    for (let i = 0; i < W * H; i++) {
      this.buf[i * 3] = PAPER[0];
      this.buf[i * 3 + 1] = PAPER[1];
      this.buf[i * 3 + 2] = PAPER[2];
    }
  }
  px(x: number, y: number, c: number[]) {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = (y * W + x) * 3;
    this.buf[i] = c[0];
    this.buf[i + 1] = c[1];
    this.buf[i + 2] = c[2];
  }
  rect(x: number, y: number, w: number, h: number, c: number[]) {
    for (let yy = y; yy < y + h; yy++)
      for (let xx = x; xx < x + w; xx++) this.px(xx, yy, c);
  }
  hline(x: number, y: number, w: number, c: number[]) {
    for (let xx = x; xx < x + w; xx++) this.px(xx, y, c);
  }
  vline(x: number, y: number, h: number, c: number[]) {
    for (let yy = y; yy < y + h; yy++) this.px(x, yy, c);
  }
  line(x0: number, y0: number, x1: number, y1: number, c: number[]) {
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    let x = x0;
    let y = y0;
    for (;;) {
      this.px(x, y, c);
      if (x === x1 && y === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y += sy;
      }
    }
  }
  circle(cx: number, cy: number, r: number, c: number[]) {
    for (let yy = cy - r; yy <= cy + r; yy++)
      for (let xx = cx - r; xx <= cx + r; xx++) {
        const dx = xx - cx;
        const dy = yy - cy;
        if (dx * dx + dy * dy <= r * r) this.px(xx, yy, c);
      }
  }
  // filled triangle
  tri(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: number[]) {
    const minY = Math.min(y0, y1, y2);
    const maxY = Math.max(y0, y1, y2);
    for (let y = minY; y <= maxY; y++) {
      const xs: number[] = [];
      const edges = [
        [x0, y0, x1, y1],
        [x1, y1, x2, y2],
        [x2, y2, x0, y0],
      ];
      for (const [ax, ay, bx, by] of edges) {
        if ((ay <= y && by > y) || (by <= y && ay > y)) {
          xs.push(ax + ((y - ay) * (bx - ax)) / (by - ay));
        }
      }
      if (xs.length >= 2) {
        const a = Math.min(...xs);
        const b = Math.max(...xs);
        for (let x = Math.ceil(a); x <= Math.floor(b); x++) this.px(x, y, c);
      }
    }
  }
  // filled starburst (explosion) centred at cx,cy
  burst(cx: number, cy: number, rOuter: number, rInner: number, points: number, c: number[]) {
    const pts: [number, number][] = [];
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? rOuter : rInner;
      const a = (i * Math.PI) / points - Math.PI / 2;
      pts.push([Math.round(cx + r * Math.cos(a)), Math.round(cy + r * Math.sin(a))]);
    }
    // fan triangulation from centre
    for (let i = 0; i < pts.length; i++) {
      const [ax, ay] = pts[i];
      const [bx, by] = pts[(i + 1) % pts.length];
      this.tri(cx, cy, ax, ay, bx, by, c);
    }
  }
  text(x: number, y: number, s: string, scale: number, c: number[]) {
    let cx = x;
    for (const ch of s) {
      const g = FONT[ch.toUpperCase()] ?? FONT["?"];
      for (let r = 0; r < 7; r++) {
        for (let col = 0; col < 5; col++) {
          if (g[r][col] === "#") {
            this.rect(cx + col * scale, y + r * scale, scale, scale, c);
          }
        }
      }
      cx += 6 * scale;
    }
  }
  textCenter(cx: number, y: number, s: string, scale: number, c: number[]) {
    this.text(cx - Math.floor(textWidth(s, scale) / 2), y, s, scale, c);
  }
}

// ---- PNG encoder (deterministic) ----
const CRC_TABLE: number[] = (() => {
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t.push(c >>> 0);
  }
  return t;
})();

function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  const crcIn = new Uint8Array(4 + data.length);
  crcIn.set(out.subarray(4, 8 + data.length));
  dv.setUint32(8 + data.length, crc32(crcIn));
  return out;
}

function encodePNG(cv: Canvas): Uint8Array {
  const raw = new Uint8Array(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    raw.set(cv.buf.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  const ihdr = new Uint8Array(13);
  const dv = new DataView(ihdr.buffer);
  dv.setUint32(0, W);
  dv.setUint32(4, H);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const sig = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const parts = [sig, chunk("IHDR", ihdr), chunk("IDAT", idat), chunk("IEND", new Uint8Array(0))];
  const total = parts.reduce((a, p) => a + p.length, 0);
  const out = new Uint8Array(total);
  let off = 0;
  for (const p of parts) {
    out.set(p, off);
    off += p.length;
  }
  return out;
}

// ---- lead illustration: school beside a mining explosives depot, blast ----
function drawLead(cv: Canvas, x: number, y: number, w: number, h: number) {
  cv.rect(x, y, w, h, SKY);
  // distant mountains (Kunar valley)
  cv.tri(x, y + h, x + 190, y + 58, x + 330, y + h, MOUNTAIN);
  cv.tri(x + 250, y + h, x + 430, y + 30, x + 620, y + h, MOUNTAIN);
  cv.tri(x + 560, y + h, x + 760, y + 66, x + w, y + h, MOUNTAIN);
  // ground
  cv.rect(x, y + h - 34, w, 34, GROUND);
  cv.hline(x, y + h - 34, w, MUTED);
  // school building, left-centre
  const sx = x + 60;
  const sy = y + 96;
  cv.rect(sx, sy, 300, 90, WALL);
  cv.tri(sx - 14, sy, sx + 150, sy - 44, sx + 314, sy, ROOF);
  cv.rect(sx, sy + 88, 300, 4, INK);
  // windows, one row dark, one row blown out
  for (let i = 0; i < 5; i++) {
    const wx = sx + 18 + i * 56;
    cv.rect(wx, sy + 18, 34, 26, DARK);
    cv.rect(wx + 3, sy + 21, 12, 20, SKY);
  }
  // door
  cv.rect(sx + 132, sy + 52, 36, 38, DARK);
  // flag pole + flag
  cv.vline(sx + 150, sy - 78, 40, INK);
  cv.tri(sx + 150, sy - 78, sx + 186, sy - 68, sx + 150, sy - 58, RED);
  // blast, right of the school: depot shed + burst + smoke
  const bx = x + 640;
  const by = y + 120;
  // depot shed, half-collapsed
  cv.rect(bx - 30, by + 40, 130, 46, [178, 164, 140]);
  cv.tri(bx - 38, by + 40, bx + 35, by + 8, bx + 108, by + 40, [122, 74, 43]);
  cv.line(bx + 40, by + 8, bx + 70, by + 40, INK);
  // explosion burst
  cv.burst(bx + 40, by - 6, 86, 34, 12, BLAST);
  cv.burst(bx + 40, by - 6, 52, 22, 10, BLAST_CORE);
  cv.circle(bx + 40, by - 6, 20, [255, 236, 180]);
  // smoke clouds rising
  cv.circle(bx - 40, by - 66, 30, SMOKE);
  cv.circle(bx + 8, by - 84, 36, SMOKE);
  cv.circle(bx + 66, by - 62, 28, SMOKE);
  cv.circle(bx + 108, by - 34, 22, SMOKE);
  // debris dots
  const debris: [number, number][] = [
    [bx - 90, by + 10],
    [bx - 60, by - 20],
    [bx + 120, by - 50],
    [bx + 150, by + 4],
    [bx + 96, by + 30],
    [bx - 110, by + 26],
  ];
  for (const [dx, dy] of debris) cv.circle(dx, dy, 4, INK);
  // cracked wall lines on the school
  cv.line(sx + 210, sy + 10, sx + 226, sy + 44, INK);
  cv.line(sx + 226, sy + 44, sx + 214, sy + 70, INK);
  cv.line(sx + 262, sy + 20, sx + 272, sy + 52, INK);
  // caption band
  cv.rect(x, y + h - 26, w, 26, INK);
  cv.text(x + 12, y + h - 20, "ASADABAD, KUNAR PROVINCE - 10:00 LOCAL TIME", 2, WHITE);
}

// ---- small secondary illustrations (150x62) ----
function drawDrones(cv: Canvas, x: number, y: number) {
  cv.rect(x, y, 150, 62, [24, 34, 52]);
  // dotted flight paths
  for (let i = 0; i < 9; i++) cv.px(x + 8 + i * 7, y + 46 - i * 2, [150, 170, 200]);
  for (let i = 0; i < 8; i++) cv.px(x + 84 + i * 7, y + 50 - i * 4, [150, 170, 200]);
  // drone silhouettes
  const drone = (dx: number, dy: number) => {
    cv.rect(dx, dy, 18, 6, WHITE);
    cv.hline(dx - 6, dy - 3, 30, WHITE);
    cv.hline(dx - 6, dy + 8, 30, WHITE);
    cv.vline(dx + 9, dy - 4, 14, WHITE);
  };
  drone(x + 22, y + 14);
  drone(x + 66, y + 8);
  drone(x + 108, y + 20);
  cv.circle(x + 128, y + 48, 4, RED);
  cv.circle(x + 136, y + 44, 3, RED);
}

function drawBallot(cv: Canvas, x: number, y: number) {
  cv.rect(x, y, 150, 62, [226, 236, 244]);
  // ballot box
  cv.rect(x + 52, y + 22, 58, 34, BLUE);
  cv.rect(x + 46, y + 16, 70, 8, BLUE);
  cv.rect(x + 66, y + 18, 30, 3, INK);
  // paper going in
  cv.rect(x + 66, y + 2, 30, 16, WHITE);
  cv.rect(x + 66, y + 2, 30, 16, WHITE);
  cv.hline(x + 70, y + 6, 22, INK);
  cv.hline(x + 70, y + 11, 22, INK);
  // big check mark
  cv.line(x + 116, y + 34, x + 126, y + 48, RED);
  cv.line(x + 126, y + 48, x + 146, y + 16, RED);
  cv.line(x + 117, y + 34, x + 127, y + 48, RED);
  cv.line(x + 127, y + 48, x + 147, y + 16, RED);
  // small ballot papers
  cv.rect(x + 8, y + 30, 26, 18, WHITE);
  cv.hline(x + 12, y + 35, 18, INK);
  cv.hline(x + 12, y + 41, 18, INK);
}

function drawClinic(cv: Canvas, x: number, y: number) {
  cv.rect(x, y, 150, 62, [236, 228, 214]);
  // clinic building
  cv.rect(x + 34, y + 14, 82, 42, WHITE);
  cv.rect(x + 34, y + 14, 82, 6, RED);
  // red cross sign
  cv.rect(x + 66, y + 2, 18, 8, RED);
  cv.rect(x + 70, y - 1, 10, 14, RED);
  // door + windows
  cv.rect(x + 68, y + 34, 14, 22, DARK);
  cv.rect(x + 42, y + 26, 14, 12, [31, 58, 95]);
  cv.rect(x + 94, y + 26, 14, 12, [31, 58, 95]);
  // crack lines from the strike
  cv.line(x + 116, y + 14, x + 124, y + 34, INK);
  cv.line(x + 124, y + 34, x + 118, y + 50, INK);
  cv.line(x + 40, y + 18, x + 48, y + 36, INK);
  // fallen rubble
  cv.rect(x + 120, y + 52, 22, 6, MUTED);
  cv.rect(x + 8, y + 52, 18, 6, MUTED);
}

// ---- compose the front page ----
function build(): Canvas {
  const cv = new Canvas();
  const MX = 28; // margin
  const RX = W - MX; // right edge

  // masthead
  cv.textCenter(512, 20, "THE WORLD", 11, INK);
  cv.hline(MX, 104, RX - MX, INK);
  cv.hline(MX, 108, RX - MX, INK);
  cv.text(MX, 118, "SATURDAY, 28 NOVEMBER 2026", 3, INK);
  cv.text(RX - textWidth("IN ONE IMAGE", 3), 118, "IN ONE IMAGE", 3, RED);
  cv.hline(MX, 144, RX - MX, INK);

  // lead illustration
  drawLead(cv, MX, 156, RX - MX, 216);

  // lead headline (own band, clear gap)
  cv.textCenter(512, 388, "SCHOOL BLAST KILLS AT LEAST 10", 5, RED);
  cv.textCenter(512, 432, "110 HURT IN AFGHANISTAN", 5, INK);

  // lead deck: 4 factual lines
  const deck = [
    "An explosives depot for mining blew up beside",
    "a school in Asadabad on Saturday morning.",
    "110 people were hurt, most of them children.",
    "Early reports put the toll at 7 dead, 99 hurt.",
  ];
  deck.forEach((line, i) => cv.textCenter(512, 482 + i * 25, line, 3, INK));

  // divider
  cv.hline(MX, 592, RX - MX, INK);

  // secondary stories: 3 rows
  const rows = [
    {
      draw: drawDrones,
      head: "DRONE WAR ESCALATES OVERNIGHT",
      f1: "Russia claims 1,246 drones downed",
      f2: "Kyiv says it shot down 141 of 162 launched",
    },
    {
      draw: drawBallot,
      head: "TAIWAN VOTES AS CHINA SENDS JETS",
      f1: "Local polls in 22 cities, nuclear referendum",
      f2: "China sends 33 jets and 8 ships nearby",
    },
    {
      draw: drawClinic,
      head: "ISRAELI STRIKE KILLS TWO MSF STAFF",
      f1: "Two aid workers killed at a Gaza City clinic",
      f2: "17 MSF staff killed in the war so far",
    },
  ];
  rows.forEach((row, i) => {
    const y = 606 + i * 78;
    cv.rect(MX, y, 150, 62, WHITE);
    row.draw(cv, MX, y);
    cv.text(MX + 168, y, row.head, 3, BLUE);
    cv.text(MX + 168, y + 27, row.f1, 3, INK);
    cv.text(MX + 168, y + 52, row.f2, 3, INK);
  });

  // footer divider + briefs
  cv.hline(MX, 846, RX - MX, INK);
  cv.text(MX, 858, "IN BRIEF", 3, RED);
  cv.text(RX - textWidth("SOURCES: REUTERS \u00b7 AP \u00b7 AFP \u00b7 CNN", 2), 861, "SOURCES: REUTERS \u00b7 AP \u00b7 AFP \u00b7 CNN", 2, MUTED);
  const briefs = [
    "SAUDI ARABIA downs Houthi missile bound for Riyadh",
    "VICTORIA: conservatives win after 12 years of Labor",
    "KENYA: cult leader Mackenzie guilty of 123 murders",
    "SPAIN votes Sunday in snap poll; conservatives lead",
  ];
  briefs.forEach((b, i) => {
    cv.text(MX, 890 + i * 25, "\u2022 " + b, 3, INK);
  });

  return cv;
}

function main() {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  mkdirSync(outDir, { recursive: true });
  const cv = build();
  const png = encodePNG(cv);
  writeFileSync(`${outDir}/entry.png`, png);
  const dossier = {
    title: "THE WORLD — Saturday, 28 November 2026",
    competition: "news-image-20261128",
    lead: "Explosion at a mining explosives depot beside a school in Asadabad, Kunar, Afghanistan: at least 10 killed, 110 hurt, most of them children. Early reports: 7 dead, 99 hurt.",
    secondary: [
      "Russia claims air defences downed 1,246 Ukrainian drones overnight; Kyiv says it shot down 141 of 162 Russian drones launched.",
      "Taiwan holds local elections in 22 cities and counties plus a referendum on nuclear power; China sends 33 jets and 8 warships nearby.",
      "Israeli strike kills two MSF staff outside a Gaza City clinic; 17 MSF staff have now been killed in the war.",
    ],
    briefs: [
      "Saudi Arabia intercepts a Houthi cruise missile aimed at Riyadh, the third in 72 hours.",
      "Conservatives win Victoria state election in Australia, ending 12 years of Labor rule.",
      "Kenya: cult leader Paul Mackenzie found guilty of murdering 123 followers (Shakahola).",
      "Spain votes Sunday in a snap election; the conservative PP leads the polls.",
    ],
    sources: ["Reuters", "AP", "AFP", "CNN"],
    date: "2026-11-28",
  };
  writeFileSync(`${outDir}/dossier.json`, JSON.stringify(dossier, null, 2) + "\n");
}

main();
