// Builds the Smart Clusive pitch deck (UNDP Youth AI4SDGs Impact Challenge 2027).
// Usage: npm i pptxgenjs && node build.js  ->  SmartClusive_PitchDeck.pptx
const path = require("path");
const pptxgen = require("pptxgenjs");

const C = {
  navy: "0B1B3A",
  navy2: "12264D",
  card: "16305E",
  line: "24407A",
  cyan: "22D3EE",
  amber: "FBBF24",
  white: "FFFFFF",
  muted: "A9B8D6",
  dim: "6F82A8",
};
const FONT = "Segoe UI";
const asset = (f) => path.join(__dirname, "assets", f);

const pptx = new pptxgen();
pptx.layout = "LAYOUT_WIDE"; // 13.333 x 7.5 in
pptx.title = "Smart Clusive — Pitch Deck";
pptx.company = "Smart Clusive";

const TOTAL = 10;

// ---------- helpers ----------
function base(slide, n) {
  slide.background = { color: C.navy };
  // soft glow circles for depth
  slide.addShape(pptx.ShapeType.ellipse, {
    x: 10.2, y: -2.2, w: 5.2, h: 5.2,
    fill: { color: C.cyan, transparency: 92 }, line: { type: "none" },
  });
  slide.addShape(pptx.ShapeType.ellipse, {
    x: -1.8, y: 5.6, w: 3.6, h: 3.6,
    fill: { color: C.amber, transparency: 94 }, line: { type: "none" },
  });
  if (n) {
    // footer
    slide.addShape(pptx.ShapeType.line, {
      x: 0.6, y: 7.0, w: 12.13, h: 0, line: { color: C.line, width: 0.75 },
    });
    slide.addText(
      [
        { text: "SMART", options: { color: C.white, bold: true } },
        { text: "CLUSIVE", options: { color: C.cyan, bold: true } },
        { text: "   ·   UNDP × Tencent Youth AI4SDGs Impact Challenge 2027", options: { color: C.dim } },
      ],
      { x: 0.6, y: 7.05, w: 9, h: 0.35, fontFace: FONT, fontSize: 10, margin: 0 }
    );
    slide.addText(`${String(n).padStart(2, "0")} / ${TOTAL}`, {
      x: 11.2, y: 7.05, w: 1.53, h: 0.35, fontFace: FONT, fontSize: 10,
      color: C.dim, align: "right", margin: 0,
    });
  }
}

function header(slide, kicker, title, subtitleId) {
  slide.addText(kicker.toUpperCase(), {
    x: 0.6, y: 0.45, w: 8, h: 0.35, fontFace: FONT, fontSize: 12, bold: true,
    color: C.cyan, charSpacing: 4, margin: 0,
  });
  slide.addText(title, {
    x: 0.6, y: 0.8, w: 12.1, h: 0.8, fontFace: FONT, fontSize: 28, bold: true,
    color: C.white, margin: 0, valign: "top",
  });
  if (subtitleId) {
    slide.addText(subtitleId, {
      x: 0.6, y: 1.55, w: 12.1, h: 0.4, fontFace: FONT, fontSize: 13, italic: true,
      color: C.muted, margin: 0,
    });
  }
}

function card(slide, x, y, w, h, opts = {}) {
  slide.addShape(pptx.ShapeType.roundRect, {
    x, y, w, h, rectRadius: 0.12,
    fill: { color: opts.fill || C.card },
    line: { color: opts.border || C.line, width: 1 },
  });
  if (opts.accent) {
    slide.addShape(pptx.ShapeType.rect, {
      x: x + 0.25, y: y + 0.25, w: 0.5, h: 0.07, fill: { color: opts.accent }, line: { type: "none" },
    });
  }
}

// Verified references (checked Dec 2026). Each key is used on the slides as a
// clickable source label and listed in full in the speaker notes.
const REF = {
  ski: ["[1] Kemenkes SKI 2023 via Databoks (Jul 2024)", "https://databoks.katadata.co.id/en/consumer-services/statistics/66a13e9eb02df/indonesias-disability-prevalence-in-2023"],
  regsosek: ["[2] Bapppeda Prov. Gorontalo policy brief, Regsosek 2022 data (2025)", "https://bapppeda.gorontaloprov.go.id/rinovgo/storage/policy_briefs/1739502712_PEMENUHAN%20AKSES%20LAYANAN%20PENDIDIKAN%20KHUSUS%20DI%20PROVINSI%20GORONTALO.pdf"],
  bps: ["[3] BPS via ANTARA (Jun 2025)", "https://en.antaranews.com/news/361361/mpr-calls-for-expanding-higher-education-access-for-disabled"],
  sakernas: ["[4] BPS Sakernas Aug 2025 via Kemnaker / InfoPublik (Nov 2026)", "https://infopublik.id/kategori/nasional-ekonomi-bisnis/998056/kemnaker-perluas-pelatihan-vokasi-disabilitas-baru-3358-persen-terserap-di-sektor-formal"],
  jbi: ["[5] Kemenko PMK, Selaras Bahasa Isyarat (Oct 2025)", "https://www.kemenkopmk.go.id/kemenko-pmk-bergerak-bersama-wujudkan-selaras-bahasa-isyarat"],
  wfd: ["[6] WFD Ordinary Members", "https://wfdeaf.org/our-members/ordinary-members/"],
};

function source(slide, keys) {
  const runs = [{ text: "Sources:  ", options: { bold: true } }];
  keys.forEach((k, i) => {
    const [label, url] = REF[k];
    runs.push({ text: label, options: { hyperlink: { url, tooltip: url }, color: C.muted } });
    if (i < keys.length - 1) runs.push({ text: "   ·   " });
  });
  slide.addText(runs, {
    x: 0.6, y: 6.5, w: 12.1, h: 0.4, fontFace: FONT, fontSize: 9, color: C.dim,
    margin: 0, valign: "bottom",
  });
  slide.addNotes("Sources:\n" + keys.map((k) => `${REF[k][0]}: ${REF[k][1]}`).join("\n"));
}

function pill(slide, x, y, w, text, color) {
  slide.addShape(pptx.ShapeType.roundRect, {
    x, y, w, h: 0.38, rectRadius: 0.19,
    fill: { color, transparency: 80 }, line: { color, width: 1 },
  });
  slide.addText(text, {
    x, y, w, h: 0.38, fontFace: FONT, fontSize: 11, bold: true, color,
    align: "center", valign: "middle", margin: 0,
  });
}

function numberBadge(slide, x, y, n, color) {
  slide.addShape(pptx.ShapeType.ellipse, {
    x, y, w: 0.55, h: 0.55, fill: { color }, line: { type: "none" },
  });
  slide.addText(String(n), {
    x, y, w: 0.55, h: 0.55, fontFace: FONT, fontSize: 16, bold: true,
    color: C.navy, align: "center", valign: "middle", margin: 0,
  });
}

// =====================================================================
// 1. COVER
// =====================================================================
{
  const s = pptx.addSlide();
  base(s, 0);
  s.addShape(pptx.ShapeType.ellipse, {
    x: 7.6, y: 0.6, w: 6.6, h: 6.6, fill: { color: C.cyan, transparency: 90 }, line: { type: "none" },
  });

  pill(s, 0.8, 0.8, 3.2, "THEME · DISABILITY INCLUSION", C.amber);

  s.addText(
    [
      { text: "SMART", options: { color: C.white } },
      { text: "CLUSIVE", options: { color: C.cyan } },
    ],
    { x: 0.8, y: 1.6, w: 7.4, h: 1.2, fontFace: FONT, fontSize: 54, bold: true, margin: 0, fit: "shrink" }
  );
  s.addText("Visual-AI English & sign language learning for Deaf Indonesians", {
    x: 0.8, y: 2.85, w: 7, h: 1.1, fontFace: FONT, fontSize: 24, color: C.white, margin: 0, valign: "top",
  });
  s.addText("Belajar bahasa Inggris & bahasa isyarat secara visual, mandiri, dan inklusif.", {
    x: 0.8, y: 3.95, w: 7, h: 0.5, fontFace: FONT, fontSize: 14, italic: true, color: C.muted, margin: 0,
  });

  // meta row
  const meta = [
    ["PILOT", "Gorontalo, Indonesia"],
    ["STAGE", "MVP · Community pilot"],
    ["LIVE", "smartclusive.vercel.app"],
  ];
  meta.forEach(([k, v], i) => {
    const x = 0.8 + i * 2.45;
    s.addText(k, { x, y: 5.15, w: 2.3, h: 0.3, fontFace: FONT, fontSize: 10, bold: true, color: C.cyan, charSpacing: 3, margin: 0 });
    s.addText(v, { x, y: 5.45, w: 2.3, h: 0.4, fontFace: FONT, fontSize: 13, color: C.white, margin: 0 });
  });
  s.addText("UNDP × Tencent Charity Foundation  ·  Youth AI4SDGs Impact Challenge 2027", {
    x: 0.8, y: 6.6, w: 8, h: 0.35, fontFace: FONT, fontSize: 11, color: C.dim, margin: 0,
  });

  // fingerspelling cards "SIGN"
  "SIGN".split("").forEach((L, i) => {
    const x = 8.35 + (i % 2) * 2.25;
    const y = 1.35 + Math.floor(i / 2) * 2.55;
    s.addShape(pptx.ShapeType.roundRect, {
      x, y, w: 2.0, h: 2.3, rectRadius: 0.15, fill: { color: C.white }, line: { color: C.cyan, width: 2 },
    });
    s.addImage({ path: asset(`asl_${L}.png`), x: x + 0.45, y: y + 0.18, w: 1.1, h: 1.44, altText: `Hand sign for letter ${L}` });
    s.addText(L, {
      x, y: y + 1.68, w: 2.0, h: 0.5, fontFace: FONT, fontSize: 22, bold: true, color: C.navy, align: "center", margin: 0,
    });
  });
}

// =====================================================================
// 2. PROBLEM
// =====================================================================
{
  const s = pptx.addSlide();
  base(s, 2);
  header(s, "The problem", "Deaf learners are locked out of everyday English", "Masalah: Teman Tuli kesulitan belajar bahasa Inggris sehari-hari");

  s.addText(
    "Deaf adults and youth in Indonesia lack an accessible way to learn the everyday English needed to read public signs, use digital tools and qualify for formal jobs.",
    { x: 0.6, y: 2.1, w: 12.1, h: 0.8, fontFace: FONT, fontSize: 16, color: C.white, margin: 0, valign: "top" }
  );

  const stats = [
    ["0.4%", "of Indonesians aged 1+ have a hearing disability, and only 4.1% of them use a hearing aid", "[1] SKI 2023", C.cyan],
    ["24,344", "persons with disabilities in Gorontalo, our pilot region. 2,946 have never attended school", "[2] Regsosek 2022", C.amber],
    ["2.8%", "of Indonesia's 17.9 million persons with disabilities have completed higher education", "[3] BPS", C.cyan],
    ["66.48%", "of 1.17 million workers with disabilities are in informal jobs, without secure employment", "[4] Sakernas Aug 2025", C.amber],
  ];
  stats.forEach(([big, txt, src, col], i) => {
    const x = 0.6 + i * 3.08, y = 3.15, w = 2.86, h = 3.1;
    card(s, x, y, w, h);
    s.addShape(pptx.ShapeType.rect, { x, y: y + 0.35, w: 0.08, h: 0.9, fill: { color: col }, line: { type: "none" } });
    s.addText(big, { x: x + 0.3, y: y + 0.3, w: w - 0.5, h: 1.0, fontFace: FONT, fontSize: 40, bold: true, color: col, margin: 0 });
    s.addText(txt, { x: x + 0.3, y: y + 1.4, w: w - 0.55, h: 1.2, fontFace: FONT, fontSize: 13, color: C.white, margin: 0, valign: "top" });
    s.addText(src, { x: x + 0.3, y: y + 2.6, w: w - 0.5, h: 0.3, fontFace: FONT, fontSize: 10, color: C.muted, margin: 0 });
  });
  source(s, ["ski", "regsosek", "bps", "sakernas"]);
}

// =====================================================================
// 3. GAPS & BOTTLENECKS
// =====================================================================
{
  const s = pptx.addSlide();
  base(s, 3);
  header(s, "Why it persists", "Too few teachers, and apps built for listening", "Hambatan: juru bahasa isyarat terbatas & aplikasi berbasis audio");

  // big ratio hero
  card(s, 0.6, 2.2, 5.0, 4.2, { fill: C.navy2, border: C.cyan });
  s.addText("1 : 3,840", { x: 0.9, y: 2.5, w: 4.5, h: 1.2, fontFace: FONT, fontSize: 54, bold: true, color: C.cyan, margin: 0 });
  s.addText("certified sign language interpreter per Deaf citizens", {
    x: 0.9, y: 3.7, w: 4.4, h: 0.7, fontFace: FONT, fontSize: 15, color: C.white, margin: 0, valign: "top",
  });
  s.addText("Only ~500 certified interpreters (JBI) serve 1.92 million Deaf Indonesians. WHO recommends 1 per 100 [5].", {
    x: 0.9, y: 4.55, w: 4.4, h: 1.2, fontFace: FONT, fontSize: 12, color: C.muted, margin: 0, valign: "top",
  });

  const gaps = [
    ["Only 8 special schools (SLB)", "in all of Gorontalo, and 80.3% of their 213 educators are not certified [2]."],
    ["Audio-centric EdTech", "Mainstream English apps rely on listening and speaking drills."],
    ["Static sign dictionaries", "Videos and charts give no feedback on whether a learner signs correctly."],
    ["No adult pathway", "Deaf adults outside school have no self-paced tool for practical English."],
  ];
  gaps.forEach(([t, d], i) => {
    const y = 2.2 + i * 1.06;
    card(s, 5.9, y, 6.83, 0.92);
    numberBadge(s, 6.1, y + 0.18, i + 1, i % 2 ? C.amber : C.cyan);
    s.addText(t, { x: 6.85, y: y + 0.1, w: 5.7, h: 0.38, fontFace: FONT, fontSize: 15, bold: true, color: C.white, margin: 0 });
    s.addText(d, { x: 6.85, y: y + 0.47, w: 5.7, h: 0.38, fontFace: FONT, fontSize: 12, color: C.muted, margin: 0 });
  });
  source(s, ["jbi", "regsosek"]);
}

// =====================================================================
// 4. SOLUTION
// =====================================================================
{
  const s = pptx.addSlide();
  base(s, 4);
  header(s, "Our AI solution", "A free, browser-based visual-AI practice partner", "Solusi: platform AI visual gratis yang berjalan di browser");

  s.addText(
    "Smart Clusive pairs bilingual visual flashcards and quizzes with live computer vision that recognises fingerspelling in real time (BISINDO & ASL). It runs on ordinary phones and laptops, with no audio required.",
    { x: 0.6, y: 2.1, w: 12.1, h: 0.9, fontFace: FONT, fontSize: 15, color: C.white, margin: 0, valign: "top" }
  );

  const feats = [
    ["Kartu Kata", "Guess → Sign → Done", "Match an Indonesian word to its English picture card, then fingerspell it on camera to finish the card.", C.cyan],
    ["Sign-based Kuis", "Isyaratkan Kata & Huruf", "Answer quizzes in sign language. The AI checks each answer and updates mastery, streaks and XP.", C.amber],
    ["Foto & Pelajari", "Live object scanner", "Point the camera at real objects to learn their English and Indonesian names in context.", C.cyan],
  ];
  feats.forEach(([t, sub, d, col], i) => {
    const x = 0.6 + i * 4.1, y = 3.2, w = 3.85, h = 2.4;
    card(s, x, y, w, h, { accent: col });
    s.addText(t, { x: x + 0.25, y: y + 0.45, w: w - 0.5, h: 0.45, fontFace: FONT, fontSize: 19, bold: true, color: C.white, margin: 0 });
    s.addText(sub, { x: x + 0.25, y: y + 0.9, w: w - 0.5, h: 0.32, fontFace: FONT, fontSize: 12, bold: true, color: col, margin: 0 });
    s.addText(d, { x: x + 0.25, y: y + 1.3, w: w - 0.5, h: 1.0, fontFace: FONT, fontSize: 12, color: C.muted, margin: 0, valign: "top" });
  });

  // bottom strip
  const chips = [
    ["100", "starter words: 50 Public Places + 50 Public Signs"],
    ["No audio", "needed: feedback is fully visual"],
    ["Free", "web app, no install required"],
  ];
  chips.forEach(([b, t], i) => {
    const x = 0.6 + i * 4.1;
    s.addText([
      { text: b + "  ", options: { bold: true, color: C.amber, fontSize: 18 } },
      { text: t, options: { color: C.white, fontSize: 12 } },
    ], { x, y: 5.8, w: 3.85, h: 0.5, fontFace: FONT, margin: 0, valign: "middle" });
  });
}

// =====================================================================
// 5. HOW THE AI WORKS
// =====================================================================
{
  const s = pptx.addSlide();
  base(s, 5);
  header(s, "How AI powers it", "From a webcam frame to instant sign feedback", "Cara kerja AI: dari kamera ke umpan balik isyarat secara langsung");

  const steps = [
    ["Camera", "Learner signs in front of a phone or laptop webcam"],
    ["Hand tracking", "MediaPipe maps 21 keypoints on each hand (two-handed BISINDO and one-handed ASL)"],
    ["Letter classifier", "Trained landmark model scores letters A–Z with live confidence"],
    ["Feedback", "Checks each letter against the target word and shows sound-free tips"],
  ];
  const w = 2.75, gap = 0.37, y = 2.25;
  steps.forEach(([t, d], i) => {
    const x = 0.6 + i * (w + gap);
    card(s, x, y, w, 2.0, { fill: i === 3 ? C.navy2 : C.card, border: i === 3 ? C.cyan : C.line });
    numberBadge(s, x + 0.25, y + 0.25, i + 1, i === 3 ? C.amber : C.cyan);
    s.addText(t, { x: x + 0.25, y: y + 0.88, w: w - 0.4, h: 0.4, fontFace: FONT, fontSize: 16, bold: true, color: C.white, margin: 0 });
    s.addText(d, { x: x + 0.25, y: y + 1.28, w: w - 0.4, h: 0.7, fontFace: FONT, fontSize: 11, color: C.muted, margin: 0, valign: "top" });
    if (i < 3) {
      s.addShape(pptx.ShapeType.rightArrow, {
        x: x + w + 0.05, y: y + 0.85, w: 0.27, h: 0.3, fill: { color: C.cyan }, line: { type: "none" },
      });
    }
  });

  // MARKET example
  s.addText("EXAMPLE · SPELLING “MARKET” LETTER BY LETTER", {
    x: 0.6, y: 4.5, w: 7, h: 0.3, fontFace: FONT, fontSize: 11, bold: true, color: C.amber, charSpacing: 2, margin: 0,
  });
  "MARKET".split("").forEach((L, i) => {
    const x = 0.6 + i * 1.18;
    const done = i < 4;
    s.addShape(pptx.ShapeType.roundRect, {
      x, y: 4.9, w: 1.05, h: 1.5, rectRadius: 0.1, fill: { color: C.white },
      line: { color: done ? C.cyan : C.line, width: done ? 2.5 : 1 },
    });
    s.addImage({ path: asset(`asl_${L}.png`), x: x + 0.22, y: 4.98, w: 0.61, h: 0.8, altText: `Hand sign for ${L}` });
    s.addText(L + (done ? " ✓" : ""), {
      x, y: 5.85, w: 1.05, h: 0.45, fontFace: FONT, fontSize: 14, bold: true,
      color: done ? "0E7490" : "64748B", align: "center", margin: 0,
    });
  });

  card(s, 7.85, 4.5, 4.88, 1.9, { fill: C.navy2, border: C.amber });
  s.addText("Also: object detection", { x: 8.1, y: 4.65, w: 4.5, h: 0.35, fontFace: FONT, fontSize: 14, bold: true, color: C.amber, margin: 0 });
  s.addText("YOLOv8 with a CLIP fallback identifies everyday objects so vocabulary is linked to the learner's real surroundings.", {
    x: 8.1, y: 5.0, w: 4.45, h: 0.7, fontFace: FONT, fontSize: 11, color: C.white, margin: 0, valign: "top",
  });
  s.addText("Why AI? 1 interpreter per 3,840 Deaf citizens [5]. AI gives every learner a practice partner that is always available.", {
    x: 8.1, y: 5.7, w: 4.45, h: 0.6, fontFace: FONT, fontSize: 11, italic: true, color: C.muted, margin: 0, valign: "top",
  });
  source(s, ["jbi"]);
}

// =====================================================================
// 6. INTENDED IMPACT
// =====================================================================
{
  const s = pptx.addSlide();
  base(s, 6);
  header(s, "Intended impact", "What we will measure in the Gorontalo pilot", "Dampak yang ditargetkan: diukur melalui pilot di Gorontalo");

  const kpis = [
    ["50", "English terms", "25 Public Places + 25 Public Signs, tested before and after with paired tests and N-Gain"],
    ["4.0 / 5", "Accessibility target", "User ratings for visual clarity, menu independence and hand-tracking response"],
    ["0", "Videos stored", "Hand-tracking runs in the browser, so no learner video is kept on our servers"],
  ];
  kpis.forEach(([big, t, d], i) => {
    const x = 0.6 + i * 4.1, y = 2.2, w = 3.85, h = 2.45;
    card(s, x, y, w, h);
    s.addText(big, { x: x + 0.3, y: y + 0.25, w: w - 0.5, h: 0.9, fontFace: FONT, fontSize: 40, bold: true, color: i === 1 ? C.amber : C.cyan, margin: 0 });
    s.addText(t, { x: x + 0.3, y: y + 1.1, w: w - 0.5, h: 0.4, fontFace: FONT, fontSize: 15, bold: true, color: C.white, margin: 0 });
    s.addText(d, { x: x + 0.3, y: y + 1.5, w: w - 0.55, h: 0.85, fontFace: FONT, fontSize: 11, color: C.muted, margin: 0, valign: "top" });
  });

  s.addText("LONGER-TERM CHANGE", {
    x: 0.6, y: 4.95, w: 6, h: 0.3, fontFace: FONT, fontSize: 11, bold: true, color: C.amber, charSpacing: 2, margin: 0,
  });
  const outcomes = [
    "Read English public signs and digital interfaces independently",
    "Stronger pathways to higher education and formal jobs (UU No. 8/2016)",
    "A co-designed curriculum ready for every SLB in the region",
  ];
  outcomes.forEach((o, i) => {
    const x = 0.6 + i * 4.1;
    s.addShape(pptx.ShapeType.ellipse, { x, y: 5.45, w: 0.18, h: 0.18, fill: { color: C.cyan }, line: { type: "none" } });
    s.addText(o, { x: x + 0.3, y: 5.33, w: 3.6, h: 0.75, fontFace: FONT, fontSize: 13, color: C.white, margin: 0, valign: "top" });
  });

  ["SDG 4 · Quality Education", "SDG 8 · Decent Work", "SDG 10 · Reduced Inequalities"].forEach((t, i) => {
    pill(s, 0.6 + i * 3.0, 6.25, 2.8, t, i === 1 ? C.amber : C.cyan);
  });
}

// =====================================================================
// 7. TRACTION & PARTNERS
// =====================================================================
{
  const s = pptx.addSlide();
  base(s, 7);
  header(s, "Traction & partners", "Co-designed with the Deaf community from day one", "Mitra: dirancang bersama komunitas Tuli Gorontalo");

  // left: product status
  card(s, 0.6, 2.2, 4.3, 3.88, { fill: C.navy2, border: C.cyan });
  pill(s, 0.9, 2.5, 1.7, "MVP LIVE", C.cyan);
  s.addText("smartclusive.vercel.app", { x: 0.9, y: 3.05, w: 3.9, h: 0.45, fontFace: FONT, fontSize: 18, bold: true, color: C.white, margin: 0 });
  const live = [
    "Word cards, quizzes and lessons for 100 words",
    "Real-time BISINDO & ASL letter recognition",
    "Object scanner and personal mastery deck",
    "Web testing sessions with GERKATIN Gorontalo",
  ];
  s.addText(live.map((t) => ({ text: t, options: { bullet: { code: "25CF" }, paraSpaceAfter: 8 } })), {
    x: 0.9, y: 3.6, w: 3.85, h: 2.6, fontFace: FONT, fontSize: 12.5, color: C.white, margin: 0, valign: "top",
  });

  // right: partner timeline
  const partners = [
    ["ACTIVE", "DPD GERKATIN Provinsi Gorontalo", "Gorontalo chapter of GERKATIN, Indonesia's national member of the WFD since 1983 [6]. Pilot testers and Deaf tutors.", C.cyan],
    ["ACTIVE", "Rangkul Asa", "Local disability advocacy community supporting outreach and co-design.", C.cyan],
    ["NEXT", "SLB Negeri Kota Gorontalo", "Public special school in Gorontalo City, our first classroom roll-out.", C.amber],
    ["ALIGNED", "UNG · Provincial agencies", "Universitas Negeri Gorontalo, Dinas Dikbud and Dinas PPPA-PMD.", C.muted],
  ];
  partners.forEach(([tag, name, d, col], i) => {
    const y = 2.2 + i * 1.0;
    card(s, 5.15, y, 7.58, 0.88);
    s.addText(tag, { x: 5.35, y: y + 0.12, w: 1.2, h: 0.3, fontFace: FONT, fontSize: 10, bold: true, color: col, charSpacing: 2, margin: 0 });
    s.addText(name, { x: 6.6, y: y + 0.1, w: 6.0, h: 0.36, fontFace: FONT, fontSize: 15, bold: true, color: C.white, margin: 0 });
    s.addText(d, { x: 6.6, y: y + 0.47, w: 6.0, h: 0.38, fontFace: FONT, fontSize: 11, color: C.muted, margin: 0 });
  });
  s.addText("Model: B2B2C. We reach Deaf learners through community organisations, special schools and local government.", {
    x: 0.6, y: 6.13, w: 12.1, h: 0.3, fontFace: FONT, fontSize: 11, italic: true, color: C.muted, margin: 0,
  });
  source(s, ["wfd"]);
}

// =====================================================================
// 8. USERS & BENEFICIARIES
// =====================================================================
{
  const s = pptx.addSlide();
  base(s, 8);
  header(s, "Who we serve", "Built for Deaf learners and their teachers", "Pengguna: Teman Tuli, tutor, guru SLB, dan komunitas");

  s.addText("PRIMARY USERS", { x: 0.6, y: 2.15, w: 6, h: 0.3, fontFace: FONT, fontSize: 11, bold: true, color: C.cyan, charSpacing: 2, margin: 0 });
  const prim = [
    ["Deaf adults (20+)", "Starting with GERKATIN Gorontalo members", "Read public signs, use digital services, qualify for formal work"],
    ["Deaf students (12–19)", "Starting at SLB Negeri Kota Gorontalo", "Build English literacy for further study and future careers"],
  ];
  prim.forEach(([t, who, gain], i) => {
    const x = 0.6 + i * 6.15, y = 2.55, w = 5.95, h = 1.85;
    card(s, x, y, w, h, { fill: C.navy2, border: C.cyan });
    s.addText(t, { x: x + 0.3, y: y + 0.25, w: w - 0.6, h: 0.45, fontFace: FONT, fontSize: 20, bold: true, color: C.white, margin: 0 });
    s.addText(who, { x: x + 0.3, y: y + 0.72, w: w - 0.6, h: 0.35, fontFace: FONT, fontSize: 12, color: C.cyan, margin: 0 });
    s.addText([{ text: "Benefit: ", options: { bold: true, color: C.amber } }, { text: gain, options: { color: C.white } }], {
      x: x + 0.3, y: y + 1.15, w: w - 0.6, h: 0.5, fontFace: FONT, fontSize: 12, margin: 0, valign: "top",
    });
  });

  s.addText("SECONDARY BENEFICIARIES", { x: 0.6, y: 4.65, w: 6, h: 0.3, fontFace: FONT, fontSize: 11, bold: true, color: C.amber, charSpacing: 2, margin: 0 });
  const sec = [
    ["Deaf tutors", "Co-create lessons and build a formal portfolio"],
    ["SLB teachers", "Get a scalable visual classroom aid"],
    ["Advocacy groups", "Expand literacy outreach without overloading interpreters"],
  ];
  sec.forEach(([t, d], i) => {
    const x = 0.6 + i * 4.1, y = 5.05, w = 3.85, h = 1.3;
    card(s, x, y, w, h);
    s.addText(t, { x: x + 0.25, y: y + 0.18, w: w - 0.5, h: 0.4, fontFace: FONT, fontSize: 15, bold: true, color: C.white, margin: 0 });
    s.addText(d, { x: x + 0.25, y: y + 0.6, w: w - 0.5, h: 0.6, fontFace: FONT, fontSize: 11.5, color: C.muted, margin: 0, valign: "top" });
  });
}

// =====================================================================
// 9. TEAM
// =====================================================================
{
  const s = pptx.addSlide();
  base(s, 9);
  header(s, "Team", "A youth team across Indonesia, India and Pakistan", "Tim: pemuda dari Indonesia, India, dan Pakistan");

  // EDIT HERE: fill in roles / skills for each member.
  const team = [
    ["Nurlin Amelia Chelsi Ngadi", "Founder · Project Lead", "Community partnerships & pilot design"],
    ["Abdul", "[Role]", "[Key skill / experience]"],
    ["Aldo", "[Role]", "[Key skill / experience]"],
    ["Frangki", "[Role]", "[Key skill / experience]"],
    ["[Name]", "[Role]", "[Key skill / experience]"],
  ];
  const w = 2.3, gap = 0.155;
  team.forEach(([name, role, skill], i) => {
    const x = 0.6 + i * (w + gap), y = 2.25, h = 3.5;
    card(s, x, y, w, h);
    // avatar with initials
    const initials = name.startsWith("[") ? "?" : name.split(" ").slice(0, 2).map((p) => p[0]).join("");
    s.addShape(pptx.ShapeType.ellipse, {
      x: x + (w - 1.3) / 2, y: y + 0.3, w: 1.3, h: 1.3,
      fill: { color: i % 2 ? C.amber : C.cyan, transparency: 15 }, line: { color: C.white, width: 2 },
    });
    s.addText(initials, {
      x: x + (w - 1.3) / 2, y: y + 0.3, w: 1.3, h: 1.3, fontFace: FONT, fontSize: 28, bold: true,
      color: C.navy, align: "center", valign: "middle", margin: 0,
    });
    s.addText(name, { x: x + 0.15, y: y + 1.75, w: w - 0.3, h: 0.65, fontFace: FONT, fontSize: 13.5, bold: true, color: C.white, align: "center", valign: "top", margin: 0 });
    s.addText(role, { x: x + 0.15, y: y + 2.4, w: w - 0.3, h: 0.35, fontFace: FONT, fontSize: 11, bold: true, color: i % 2 ? C.amber : C.cyan, align: "center", margin: 0 });
    s.addText(skill, { x: x + 0.15, y: y + 2.78, w: w - 0.3, h: 0.6, fontFace: FONT, fontSize: 10.5, color: C.muted, align: "center", valign: "top", margin: 0 });
  });

  card(s, 0.6, 6.0, 12.13, 0.6, { fill: C.navy2, border: C.amber });
  s.addText([
    { text: "Community co-designers:  ", options: { bold: true, color: C.amber } },
    { text: "Deaf tutors from DPD GERKATIN Gorontalo validate every sign and lesson.", options: { color: C.white } },
  ], { x: 0.85, y: 6.0, w: 11.7, h: 0.6, fontFace: FONT, fontSize: 13, valign: "middle", margin: 0 });
}

// =====================================================================
// 10. FUTURE PLAN
// =====================================================================
{
  const s = pptx.addSlide();
  base(s, 10);
  header(s, "Future plan", "From one pilot to a regional network", "Rencana: dari pilot Gorontalo menuju jaringan Asia-Pasifik");

  // timeline line
  s.addShape(pptx.ShapeType.line, { x: 0.9, y: 2.55, w: 11.5, h: 0, line: { color: C.line, width: 2 } });
  const phases = [
    ["PHASE 1 · NOW", "Community pilot", "GERKATIN Gorontalo & Rangkul Asa. Pre/post tests on 50 terms and accessibility ratings.", C.cyan],
    ["PHASE 2 · 2027", "School integration", "SLB Negeri Kota Gorontalo, then all 8 SLBs with Dinas Dikbud. Teacher training and dashboards.", C.amber],
    ["PHASE 3 · 2028+", "Regional scale", "Localise for Deaf networks in India and Pakistan. More BISINDO signs, mobile and offline mode.", C.cyan],
  ];
  phases.forEach(([tag, t, d, col], i) => {
    const x = 0.6 + i * 4.1, w = 3.85;
    s.addShape(pptx.ShapeType.ellipse, { x: x + 0.2, y: 2.4, w: 0.3, h: 0.3, fill: { color: col }, line: { color: C.navy, width: 3 } });
    card(s, x, 2.95, w, 2.05);
    s.addText(tag, { x: x + 0.25, y: 3.1, w: w - 0.5, h: 0.3, fontFace: FONT, fontSize: 10, bold: true, color: col, charSpacing: 2, margin: 0 });
    s.addText(t, { x: x + 0.25, y: 3.4, w: w - 0.5, h: 0.45, fontFace: FONT, fontSize: 18, bold: true, color: C.white, margin: 0 });
    s.addText(d, { x: x + 0.25, y: 3.9, w: w - 0.5, h: 1.0, fontFace: FONT, fontSize: 11.5, color: C.muted, margin: 0, valign: "top" });
  });

  // ask + sustainability
  card(s, 0.6, 5.25, 7.3, 1.45, { fill: C.navy2, border: C.amber });
  s.addText("WHAT AI4SDGs UNLOCKS", { x: 0.85, y: 5.38, w: 6.8, h: 0.3, fontFace: FONT, fontSize: 10, bold: true, color: C.amber, charSpacing: 2, margin: 0 });
  s.addText("Mentorship to validate pilot results, a USD 5–10K grant to fund Deaf tutors and SLB roll-out, and AI credits to improve BISINDO recognition.", {
    x: 0.85, y: 5.7, w: 6.85, h: 0.9, fontFace: FONT, fontSize: 12, color: C.white, margin: 0, valign: "top",
  });
  card(s, 8.1, 5.25, 4.63, 1.45);
  s.addText("SUSTAINABILITY", { x: 8.35, y: 5.38, w: 4.2, h: 0.3, fontFace: FONT, fontSize: 10, bold: true, color: C.cyan, charSpacing: 2, margin: 0 });
  s.addText("Certified Deaf tutors, an open curriculum, trained teachers and partnerships with schools and local government.", {
    x: 8.35, y: 5.7, w: 4.2, h: 0.9, fontFace: FONT, fontSize: 12, color: C.white, margin: 0, valign: "top",
  });
}

const out = path.join(__dirname, "SmartClusive_PitchDeck.pptx");
// Repackage for strict readers (PowerPoint, Keynote, Google Slides):
// [Content_Types].xml first, no folder entries, DEFLATE compression, and no
// content-type overrides that point at parts that do not exist.
const JSZip = require("jszip");
(async () => {
  const buf = await pptx.write({ outputType: "nodebuffer" });
  const src = await JSZip.loadAsync(buf);
  const names = Object.keys(src.files).filter((n) => !src.files[n].dir);
  let ct = await src.file("[Content_Types].xml").async("string");
  ct = ct.replace(/<Override PartName="([^"]+)"[^>]*\/>/g, (m, part) =>
    names.includes(part.replace(/^\//, "")) ? m : "");
  const outZip = new JSZip();
  outZip.file("[Content_Types].xml", ct, { createFolders: false });
  for (const n of names) {
    if (n === "[Content_Types].xml") continue;
    outZip.file(n, await src.file(n).async("nodebuffer"), { createFolders: false });
  }
  const data = await outZip.generateAsync({ type: "nodebuffer", compression: "DEFLATE", compressionOptions: { level: 6 } });
  require("fs").writeFileSync(out, data);
  console.log("Wrote " + out);
})();
