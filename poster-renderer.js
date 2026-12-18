(function (global) {
  "use strict";
  const W = 1080, H = 1350;
  const SERIF = 'Georgia, "Times New Roman", serif';
  const SANS = 'Arial, Helvetica, sans-serif';
  const STYLES = {
    "jaipur-floral": { background: "assets/jaipur-poster-background.svg", label: "Jaipur Floral" },
    "royal-heritage": { background: "assets/poster-templates/royal-heritage.svg", label: "Royal Heritage" },
    "modern-minimal": { background: "assets/poster-templates/modern-minimal.svg", label: "Modern Minimal" },
    "travel-explorer": { background: "assets/travel-explorer-template.svg", label: "Travel Explorer" },
    "festive-confetti": { background: "assets/poster-templates/festive-confetti.svg", label: "Festive Confetti" },
    "nature-garden": { background: "assets/poster-templates/nature-garden.svg", label: "Nature Garden" },
    "starlit-celebration": { background: "assets/poster-templates/starlit-celebration.svg", label: "Starlit Celebration" },
    "artistic-watercolour": { background: "assets/poster-templates/artistic-watercolour.svg", label: "Artistic Watercolour" },
    "polaroid-memories": { background: "assets/poster-templates/polaroid-memories.svg", label: "Polaroid Memories" },
    "golden-luxe": { background: "assets/poster-templates/golden-luxe.svg", label: "Golden Luxe" }
  };
  const PALETTES = {
    jaipur: { ink: "#613148", rose: "#d65d83", gold: "#bd945d", cream: "#fff8f0" },
    royal: { ink: "#f8e8bd", gold: "#d8b36b", deep: "#111d37", pale: "#fff5dc" },
    minimal: { ink: "#273431", accent: "#b87967", muted: "#77857b", paper: "#f7f5f0" },
    travel: { ink: "#294c62", rust: "#ba704e", gold: "#b99b70", paper: "#f4ead8" },
    festive: { ink: "#782b50", pink: "#e65d91", yellow: "#f4c75f", blue: "#55a9b8", paper: "#fff2ef" },
    nature: { ink: "#365641", leaf: "#75936e", rose: "#d78b7c", paper: "#f2f4e9" },
    stars: { ink: "#fff0ca", gold: "#efcf85", lilac: "#a78ac8", night: "#201b46" },
    watercolor: { ink: "#584357", rose: "#c77d9e", blue: "#87acc6", green: "#8ea994", paper: "#fff9f4" },
    polaroid: { ink: "#594b3e", muted: "#9b8067", paper: "#efe5d6", white: "#fffdf8" },
    luxe: { ink: "#f7e9c6", gold: "#dfbd73", black: "#111114", muted: "#ad9566" }
  };
  function loadImage(url) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("Poster artwork could not be loaded: " + url));
      img.src = url;
    });
  }
  function rounded(c, x, y, w, h, r) {
    r = Math.max(0, Math.min(r || 0, w / 2, h / 2));
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function pathPhoto(c, w, h, shape, radius) {
    c.beginPath();
    if (shape === "circle") c.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
    else if (shape === "arch") {
      const r = Math.min(w / 2, h * .46);
      c.moveTo(-w / 2, h / 2); c.lineTo(-w / 2, -h / 2 + r);
      c.quadraticCurveTo(-w / 2, -h / 2, 0, -h / 2);
      c.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
      c.lineTo(w / 2, h / 2); c.closePath();
    } else rounded(c, -w / 2, -h / 2, w, h, radius || 18);
  }
  function drawPhotoCover(c, img, w, h, zoom) {
    if (!img || !img.complete || !img.naturalWidth) {
      const g = c.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
      g.addColorStop(0, "#d6c1b7"); g.addColorStop(1, "#9fb6a7");
      c.fillStyle = g; c.fillRect(-w / 2, -h / 2, w, h); return;
    }
    const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight) * (zoom || 1);
    const dw = img.naturalWidth * scale, dh = img.naturalHeight * scale;
    c.drawImage(img, -dw / 2, -dh / 2, dw, dh);
  }
  function photoFrame(c, img, x, y, w, h, opts) {
    opts = opts || {};
    c.save(); c.translate(x + w / 2, y + h / 2); c.rotate(opts.angle || 0);
    if (opts.mat) {
      c.save(); c.shadowColor = opts.shadow || "rgba(30,20,15,.22)"; c.shadowBlur = 28; c.shadowOffsetY = 12;
      rounded(c, -w / 2 - opts.mat, -h / 2 - opts.mat, w + opts.mat * 2, h + opts.mat * 2 + (opts.bottom || 0), opts.radius || 10);
      c.fillStyle = opts.matColor || "#fffdf7"; c.fill(); c.restore();
    }
    c.save(); pathPhoto(c, w + (opts.border ? opts.border * 2 : 0), h + (opts.border ? opts.border * 2 : 0), opts.shape || "rect", opts.radius || 18);
    c.fillStyle = opts.borderColor || "#fff"; c.shadowColor = opts.shadow || "rgba(20,20,20,.20)"; c.shadowBlur = 25; c.shadowOffsetY = 9; c.fill(); c.restore();
    c.save(); pathPhoto(c, w, h, opts.shape || "rect", opts.radius || 18); c.clip(); drawPhotoCover(c, img, w, h, opts.zoom); c.restore();
    if (opts.outline) { c.save(); c.lineWidth = opts.outline; c.strokeStyle = opts.outlineColor || "#fff"; pathPhoto(c, w, h, opts.shape || "rect", opts.radius || 18); c.stroke(); c.restore(); }
    if (opts.bottom) {
      c.font = "italic 23px " + SERIF; c.fillStyle = opts.captionColor || "#5b4d40"; c.textAlign = "center"; c.textBaseline = "middle";
      c.fillText(opts.caption || "a moment to remember", 0, h / 2 + opts.mat + opts.bottom / 2, w + opts.mat * 1.5);
    }
    c.restore();
  }
  function fit(c, value, maxWidth, maxSize, minSize, weight, family) {
    let size = maxSize;
    while (size > minSize) { c.font = weight + " " + size + "px " + family; if (c.measureText(value).width <= maxWidth) break; size -= 2; }
    return size;
  }
  function text(c, value, x, y, width, size, color, opts) {
    opts = opts || {}; const str = String(value == null ? "" : value);
    const weight = opts.weight || "400", font = opts.font || SERIF;
    const z = fit(c, str, width, size, opts.min || Math.max(16, size * .56), weight, font);
    c.font = weight + " " + z + "px " + font; c.fillStyle = color; c.textAlign = opts.align || "center";
    c.textBaseline = opts.baseline || "middle";
    c.fillText(str, x, y, width); return z;
  }
  function linesFor(c, value, width, font) {
    c.font = font; const words = String(value || "").trim().split(/\s+/); const lines = []; let line = "";
    words.forEach(word => { const test = line ? line + " " + word : word; if (line && c.measureText(test).width > width) { lines.push(line); line = word; } else line = test; });
    if (line) lines.push(line); return lines;
  }
  function message(c, value, x, y, width, height, color, opts) {
    opts = opts || {}; const family = opts.font || SERIF, align = opts.align || "center";
    let size = opts.size || 29, rows = [];
    while (size >= 17) { rows = linesFor(c, value || "Wishing you a wonderful year ahead.", width, "400 " + size + "px " + family); if (rows.length * (size + 12) <= height) break; size--; }
    if (rows.length > 8) { rows = rows.slice(0, 8); rows[7] = rows[7].replace(/[.,;:]?$/, "…"); }
    c.font = "400 " + size + "px " + family; c.fillStyle = color; c.textAlign = align; c.textBaseline = "top";
    rows.forEach((row, i) => c.fillText(row, x, y + i * (size + 12), width));
  }
  function formattedDate(value) {
    const parts = String(value || "").slice(0, 10).split("-").map(Number);
    if (parts.length !== 3 || !parts[0] || !parts[1] || !parts[2]) return String(value || "");
    return new Date(Date.UTC(parts[0], parts[1] - 1, parts[2])).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  }
  function brand(c, color, x, y, align) {
    text(c, "FBS WISHES", x == null ? 540 : x, y == null ? 70 : y, 400, 22, color, { font: SANS, weight: "700", align: align || "center" });
  }
  function divider(c, x1, y, x2, color, width) {
    c.save(); c.strokeStyle = color; c.lineWidth = width || 2; c.beginPath(); c.moveTo(x1, y); c.lineTo(x2, y); c.stroke(); c.restore();
  }
  function pill(c, label, x, y, w, bg, fg, border) {
    c.save(); rounded(c, x - w / 2, y - 19, w, 38, 19); c.fillStyle = bg; c.fill();
    if (border) { c.strokeStyle = border; c.lineWidth = 1.5; c.stroke(); }
    text(c, label, x, y, w - 24, 16, fg, { font: SANS, weight: "700" }); c.restore();
  }
  function jaipur(c, img, p, date, name, wish) {
    const a = PALETTES.jaipur;
    photoFrame(c, img, 65, 325, 440, 640, { shape: "arch", border: 7, borderColor: "#fff9f0", outline: 2, outlineColor: a.gold, shadow: "rgba(100,45,65,.25)" });
    brand(c, a.ink, 760, 115); text(c, "A LITTLE JAIPUR MAGIC", 760, 245, 500, 20, a.gold, { font: SANS, weight: "700" });
    text(c, "HAPPY BIRTHDAY", 760, 335, 520, 47, a.ink, { font: SERIF, weight: "700" });
    divider(c, 550, 390, 970, a.gold, 3);
    text(c, name, 760, 510, 500, 78, a.rose, { font: SERIF, weight: "700", min: 28 });
    text(c, "TODAY IS ALL ABOUT YOU", 760, 590, 480, 18, a.ink, { font: SANS, weight: "700" });
    message(c, wish, 765, 665, 390, 245, a.ink, { size: 30 });
    pill(c, date.toUpperCase(), 760, 1040, 400, a.cream, a.ink, a.gold);
    text(c, "WITH LOVE & CELEBRATION", 760, 1160, 430, 19, a.rose, { font: SANS, weight: "700" });
  }
  function royal(c, img, p, date, name, wish) {
    const a = PALETTES.royal;
    c.save(); c.fillStyle = "rgba(5,12,28,.72)"; c.fillRect(560, 95, 445, 1160); c.strokeStyle = a.gold; c.lineWidth = 2; c.strokeRect(580, 115, 405, 1120); c.restore();
    photoFrame(c, img, 72, 220, 505, 845, { shape: "arch", border: 9, borderColor: a.gold, outline: 2, outlineColor: "#fff0c3", shadow: "rgba(0,0,0,.35)" });
    brand(c, a.gold, 790, 195); text(c, "BY ROYAL DECREE", 790, 315, 365, 20, a.gold, { font: SANS, weight: "700" });
    text(c, "LET THE", 790, 430, 360, 43, a.ink, { font: SERIF, weight: "400" });
    text(c, "CELEBRATION", 790, 490, 380, 45, a.ink, { font: SERIF, weight: "700" });
    text(c, "BEGIN", 790, 550, 360, 43, a.ink, { font: SERIF, weight: "400" });
    divider(c, 650, 605, 930, a.gold, 2);
    text(c, name, 790, 700, 355, 66, a.gold, { font: SERIF, weight: "700", min: 25 });
    message(c, wish, 790, 785, 325, 195, a.ink, { size: 27 });
    text(c, date.toUpperCase(), 790, 1090, 350, 18, a.gold, { font: SANS, weight: "700" });
    text(c, "A MOST GLORIOUS YEAR AWAITS", 790, 1175, 355, 14, a.ink, { font: SANS, weight: "700" });
  }
  function minimal(c, img, p, date, name, wish) {
    const a = PALETTES.minimal;
    c.save(); c.fillStyle = "rgba(255,255,255,.88)"; c.fillRect(0, 0, 495, 1350); c.restore();
    photoFrame(c, img, 530, 95, 500, 1160, { shape: "rect", radius: 4, shadow: "rgba(25,35,30,.17)" });
    brand(c, a.muted, 90, 95, "left"); text(c, "A DAY", 88, 345, 390, 112, a.ink, { font: SANS, weight: "300", align: "left", min: 46 });
    text(c, "TO CELEBRATE", 88, 445, 410, 62, a.ink, { font: SANS, weight: "700", align: "left", min: 36 });
    divider(c, 90, 520, 410, a.accent, 4);
    text(c, name, 90, 660, 390, 67, a.accent, { font: SERIF, weight: "400", align: "left", min: 26 });
    message(c, wish, 90, 735, 370, 260, a.ink, { size: 27, font: SANS, align: "left" });
    text(c, date, 90, 1135, 390, 20, a.muted, { font: SANS, weight: "700", align: "left" });
    text(c, "MAKE IT COUNT.", 90, 1220, 390, 18, a.ink, { font: SANS, weight: "700", align: "left" });
  }
  function travel(c, img, p, date, name, wish) {
    const a = PALETTES.travel;
    c.save(); c.fillStyle = "rgba(255,250,239,.93)"; rounded(c, 82, 225, 710, 650, 9); c.fill(); c.shadowColor = "rgba(60,45,28,.18)"; c.shadowBlur = 18; c.shadowOffsetY = 8; c.strokeStyle = "#cbb58f"; c.lineWidth = 2; c.stroke(); c.restore();
    photoFrame(c, img, 115, 260, 645, 510, { shape: "rect", radius: 2, shadow: "rgba(50,35,20,.22)" });
    c.save(); c.translate(875, 505); c.rotate(.12); c.strokeStyle = a.rust; c.lineWidth = 4; c.setLineDash([7, 5]); c.beginPath(); c.arc(0, 0, 105, 0, Math.PI * 2); c.stroke(); c.setLineDash([]); c.strokeStyle = a.gold; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -75); c.lineTo(0, 75); c.moveTo(-75, 0); c.lineTo(75, 0); c.stroke(); c.fillStyle = a.rust; c.beginPath(); c.moveTo(0, -60); c.lineTo(17, 24); c.lineTo(0, 12); c.lineTo(-17, 24); c.closePath(); c.fill(); c.restore();
    brand(c, a.ink, 540, 105); text(c, "THE BIRTHDAY EDITION", 540, 160, 650, 20, a.rust, { font: SANS, weight: "700" });
    pill(c, "POSTCARD NO. 01", 880, 725, 260, "#f8efdf", a.ink, "#c6a779");
    text(c, "NEXT STOP:", 540, 960, 950, 23, a.rust, { font: SANS, weight: "700" });
    text(c, name.toUpperCase(), 540, 1030, 900, 65, a.ink, { font: SERIF, weight: "700", min: 24 });
    message(c, wish, 540, 1100, 790, 105, a.ink, { size: 25 });
    text(c, date.toUpperCase(), 540, 1260, 700, 17, a.rust, { font: SANS, weight: "700" });
    c.save(); c.strokeStyle = a.rust; c.lineWidth = 3; c.setLineDash([5, 10]); c.beginPath(); c.moveTo(790, 880); c.bezierCurveTo(930, 820, 970, 930, 1015, 895); c.stroke(); c.setLineDash([]); c.restore();
  }
  function festive(c, img, p, date, name, wish) {
    const a = PALETTES.festive;
    const bg = c.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#fff6f0"); bg.addColorStop(1, "#ffe2dc");
    c.fillStyle = bg; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 46; i++) {
      const x = 35 + (i * 173) % 1010, y = 35 + (i * 257) % 1280;
      c.save(); c.translate(x, y); c.rotate((i % 7) * .3);
      c.fillStyle = [a.pink, a.yellow, a.blue][i % 3]; c.globalAlpha = .55;
      if (i % 2) c.fillRect(-4, -11, 8, 22); else { c.beginPath(); c.arc(0, 0, 5 + (i % 4), 0, Math.PI * 2); c.fill(); }
      c.restore();
    }
    text(c, "LET'S", 540, 190, 900, 120, a.ink, { font: SANS, weight: "900", min: 65 });
    text(c, "CELEBRATE!", 540, 305, 1000, 108, a.pink, { font: SANS, weight: "900", min: 54 });
    photoFrame(c, img, 320, 410, 440, 440, { shape: "circle", border: 12, borderColor: "#fffdf9", outline: 3, outlineColor: a.yellow, shadow: "rgba(120,35,75,.25)" });
    c.save(); c.translate(790, 510); c.rotate(.12); rounded(c, -130, -72, 260, 144, 12); c.fillStyle = a.yellow; c.fill(); text(c, "BIRTHDAY STAR", 0, 0, 235, 23, a.ink, { font: SANS, weight: "900" }); c.restore();
    text(c, name, 540, 930, 900, 78, a.ink, { font: SERIF, weight: "700", min: 30 });
    divider(c, 275, 990, 805, a.pink, 4);
    message(c, wish, 540, 1030, 770, 150, a.ink, { size: 28 });
    pill(c, date.toUpperCase(), 540, 1240, 420, "#fffdf8", a.ink, a.pink);
  }
  function leaf(c, x, y, scale, color, angle) {
    c.save(); c.translate(x, y); c.rotate(angle || 0); c.fillStyle = color; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-45 * scale, -45 * scale, 0, -95 * scale); c.quadraticCurveTo(45 * scale, -45 * scale, 0, 0); c.fill(); c.strokeStyle = "rgba(48,79,56,.35)"; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -85 * scale); c.stroke(); c.restore();
  }
  function nature(c, img, p, date, name, wish) {
    const a = PALETTES.nature;
    c.save(); c.strokeStyle = "#9dae8d"; c.lineWidth = 6; c.beginPath(); c.ellipse(540, 570, 390, 435, 0, 0, Math.PI * 2); c.stroke(); c.restore();
    [[150,330,.8,-.7],[200,520,.72,-1.2],[175,760,.9,-2.1],[900,330,.8,.7],[880,570,.72,1.1],[905,790,.88,2.1]].forEach(v => leaf(c,v[0],v[1],v[2],"#789771",v[3]));
    photoFrame(c, img, 295, 280, 490, 590, { shape: "arch", border: 9, borderColor: "#fffdf4", outline: 3, outlineColor: "#9fb394", shadow: "rgba(50,75,52,.20)" });
    brand(c, a.ink, 540, 115); text(c, "A DAY TO BLOOM", 540, 205, 780, 52, a.leaf, { font: SERIF, weight: "700" });
    text(c, name, 540, 990, 870, 74, a.ink, { font: SERIF, weight: "700", min: 28 });
    message(c, wish, 540, 1060, 780, 105, a.ink, { size: 26 });
    text(c, date, 540, 1240, 660, 18, a.leaf, { font: SANS, weight: "700" });
  }
  function star(c, x, y, outer, color) {
    c.save(); c.translate(x, y); c.fillStyle = color; c.beginPath();
    for (let i = 0; i < 10; i++) { const angle = -Math.PI / 2 + i * Math.PI / 5; const r = i % 2 ? outer * .32 : outer; c.lineTo(Math.cos(angle) * r, Math.sin(angle) * r); }
    c.closePath(); c.fill(); c.restore();
  }
  function starlit(c, img, p, date, name, wish) {
    const a = PALETTES.stars;
    [[115,180,10],[925,205,13],[205,465,8],[880,610,9],[130,980,12],[950,1040,8],[730,110,7],[360,220,6],[820,860,6]].forEach(v => star(c,v[0],v[1],v[2],a.gold));
    c.save(); c.strokeStyle = "rgba(239,207,133,.65)"; c.lineWidth = 3; c.beginPath(); c.arc(540, 610, 355, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.arc(540, 610, 380, 0, Math.PI * 2); c.stroke(); c.restore();
    photoFrame(c, img, 315, 385, 450, 450, { shape: "circle", border: 9, borderColor: a.gold, outline: 2, outlineColor: "#fff0ca", shadow: "rgba(0,0,0,.38)" });
    brand(c, a.gold, 540, 130); text(c, "A WISH UPON A STAR", 540, 255, 870, 46, a.ink, { font: SERIF, weight: "700" });
    text(c, name, 540, 930, 880, 78, a.gold, { font: SERIF, weight: "700", min: 28 });
    message(c, wish, 540, 1010, 790, 125, a.ink, { size: 26 });
    text(c, date.toUpperCase(), 540, 1250, 620, 17, a.gold, { font: SANS, weight: "700" });
  }
  function watercolor(c, img, p, date, name, wish) {
    const a = PALETTES.watercolor;
    const blobs = [[170,280,145,"#f4b7c9"],[930,320,170,"#b7d2e5"],[155,900,165,"#e9c2a5"],[900,970,170,"#b9d6c8"]];
    blobs.forEach((b,i) => { c.save(); c.globalAlpha = .42; c.fillStyle = b[3]; c.beginPath(); c.ellipse(b[0],b[1],b[2],b[2]*.72,(i%2?-.3:.24),0,Math.PI*2); c.fill(); c.restore(); });
    photoFrame(c, img, 95, 295, 500, 660, { shape: "rounded", radius: 230, border: 8, borderColor: "#fffaf5", outline: 2, outlineColor: "#d4a0b6", shadow: "rgba(92,67,84,.18)" });
    brand(c, a.ink, 690, 130); text(c, "A BEAUTIFUL", 760, 370, 420, 60, a.ink, { font: SERIF, weight: "400" });
    text(c, "CELEBRATION", 760, 440, 480, 55, a.rose, { font: SERIF, weight: "700" });
    text(c, name, 760, 590, 450, 68, a.ink, { font: SERIF, weight: "700", min: 26 });
    message(c, wish, 760, 675, 360, 255, a.ink, { size: 28 });
    text(c, date, 760, 1085, 430, 18, a.ink, { font: SANS, weight: "700" });
    text(c, "MAKE A LITTLE MAGIC", 540, 1230, 700, 19, a.rose, { font: SANS, weight: "700" });
  }
  function polaroid(c, img, p, date, name, wish) {
    const a = PALETTES.polaroid;
    c.save(); c.translate(540, 620); c.rotate(-.045); c.shadowColor = "rgba(58,43,29,.26)"; c.shadowBlur = 34; c.shadowOffsetY = 18;
    rounded(c, -350, -440, 700, 900, 8); c.fillStyle = a.white; c.fill(); c.restore();
    photoFrame(c, img, 220, 220, 640, 630, { shape: "rect", radius: 2, angle: -.045, shadow: "rgba(30,20,15,.2)" });
    c.save(); c.translate(540, 1050); c.rotate(-.045); text(c, name, 0, 0, 650, 64, a.ink, { font: SERIF, weight: "700" }); c.restore();
    c.save(); c.translate(880, 215); c.rotate(.12); rounded(c, -90, -22, 180, 44, 4); c.fillStyle = "rgba(211,183,143,.82)"; c.fill(); c.restore();
    brand(c, a.muted, 540, 95); message(c, wish, 540, 1145, 780, 78, a.ink, { size: 24 });
    text(c, date, 540, 1290, 720, 17, a.muted, { font: SANS, weight: "700" });
  }
  function luxe(c, img, p, date, name, wish) {
    const a = PALETTES.luxe;
    c.save(); c.strokeStyle = a.gold; c.lineWidth = 2; c.strokeRect(42, 42, 996, 1266); c.strokeRect(57, 57, 966, 1236); c.restore();
    photoFrame(c, img, 535, 205, 430, 860, { shape: "arch", border: 6, borderColor: a.gold, outline: 2, outlineColor: "#fff0c7", shadow: "rgba(0,0,0,.4)" });
    brand(c, a.gold, 280, 165); text(c, "THE ART OF", 280, 385, 430, 38, a.ink, { font: SERIF, weight: "400" });
    text(c, "CELEBRATING", 280, 445, 450, 50, a.gold, { font: SERIF, weight: "700", min: 26 });
    divider(c, 95, 500, 455, a.gold, 2);
    text(c, name, 280, 625, 430, 72, a.ink, { font: SERIF, weight: "700", min: 27 });
    message(c, wish, 280, 720, 355, 230, a.ink, { size: 26 });
    text(c, date.toUpperCase(), 280, 1080, 430, 18, a.gold, { font: SANS, weight: "700" });
    text(c, "A GOLDEN YEAR AHEAD", 540, 1195, 800, 18, a.gold, { font: SANS, weight: "700" });
  }
  async function render(post, photo) {
    const name = String(post && post.name || "Birthday Star");
    const wish = String(post && post.message || "Wishing you a lot of health, success and happiness");
    const raw = String(post && post.poster_style || "jaipur-floral").toLowerCase();
    const aliases = { jaipur: "jaipur-floral", royal: "royal-heritage", minimal: "modern-minimal", travel: "travel-explorer", festive: "festive-confetti", nature: "nature-garden", stars: "starlit-celebration", watercolor: "artistic-watercolour", polaroid: "polaroid-memories", luxe: "golden-luxe" };
    const style = aliases[raw] || raw;
    const config = STYLES[style] || STYLES["jaipur-floral"];
    const date = formattedDate(post && (post.date_of_birth || post.date));
    const canvas = document.createElement("canvas"); canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext("2d"); if (!ctx) throw new Error("Your browser cannot create a birthday image.");
    const artwork = await loadImage(new URL(config.background, document.baseURI).toString());
    ctx.drawImage(artwork, 0, 0, W, H);
    const palette = {
      "jaipur-floral": jaipur, "royal-heritage": royal, "modern-minimal": minimal, "travel-explorer": travel,
      "festive-confetti": festive, "nature-garden": nature, "starlit-celebration": starlit,
      "artistic-watercolour": watercolor, "polaroid-memories": polaroid, "golden-luxe": luxe
    }[style] || jaipur;
    palette(ctx, photo, config, date, name, wish);
    ctx.save(); ctx.globalAlpha = .22; ctx.fillStyle = style === "golden-luxe" || style === "royal-heritage" || style === "starlit-celebration" ? "#fff" : "#55433a";
    ctx.font = "11px " + SANS; ctx.textAlign = "right"; ctx.textBaseline = "bottom"; ctx.fillText("FBS WISHES", 1030, 1310); ctx.restore();
    return canvas;
  }
  global.BirthdayPosterRenderer = Object.freeze({ render, styles: Object.keys(STYLES) });
})(window);