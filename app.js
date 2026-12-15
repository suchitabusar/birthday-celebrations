(() => {
  "use strict";

  const postsRoot = document.getElementById("posts");
  let currentPosts = [];

  function makeElement(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function displayDate(value) {
    const date = new Date(String(value || "") + "T00:00:00");
    if (Number.isNaN(date.getTime())) return String(value || "");
    return date.toLocaleDateString(undefined, {
      day: "numeric",
      month: "long",
      year: "numeric"
    });
  }

  function showEmpty(message) {
    postsRoot.replaceChildren();
    const panel = makeElement("div", "empty");
    panel.appendChild(makeElement("h2", "", "🎈 A little party is on its way!"));
    panel.appendChild(makeElement("p", "", message || "Our birthday star will appear here when the celebration begins."));
    postsRoot.appendChild(panel);
  }

  function render(posts) {
    postsRoot.replaceChildren();
    currentPosts = Array.isArray(posts) ? posts : [];

    if (currentPosts.length === 0) {
      showEmpty();
      return;
    }

    currentPosts.forEach((post, index) => {
      const article = makeElement("article", "post");
      const inner = makeElement("div", "post-inner");
      const copy = makeElement("div", "copy");
      const date = makeElement("div", "date", "🎂 " + displayDate(post.date));
      const heading = makeElement("h2");
      heading.appendChild(document.createTextNode("Happy Birthday, "));
      heading.appendChild(makeElement("span", "", (post.name || "Birthday Star") + "!"));
      const message = makeElement("div", "message", post.message || "");
      const tag = makeElement("div", "party-tag", "Today we celebrate YOU! ✨");
      const actions = makeElement("div", "actions");
      const download = makeElement("button", "btn primary", "⬇ Download wish");
      const share = makeElement("button", "btn secondary", "Share the fun ↗");

      download.type = "button";
      share.type = "button";
      download.addEventListener("click", () => downloadPost(index));
      share.addEventListener("click", () => sharePost(index));

      actions.append(download, share);
      copy.append(date, heading, message, tag, actions);

      const photoWrap = makeElement("div", "photo-wrap");
      const photo = makeElement("img", "photo");
      photo.crossOrigin = "anonymous";
      photo.src = post.photo || "";
      photo.alt = "Birthday photo of " + (post.name || "Birthday Star");
      photo.loading = "lazy";
      photoWrap.appendChild(photo);

      inner.append(copy, photoWrap);
      article.appendChild(inner);
      postsRoot.appendChild(article);
    });
  }

  function roundedRect(context, x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + width, y, x + width, y + height, r);
    context.arcTo(x + width, y + height, x, y + height, r);
    context.arcTo(x, y + height, x, y, r);
    context.arcTo(x, y, x + width, y, r);
    context.closePath();
  }

  function fitText(context, text, maxWidth, startSize, minSize, weight) {
    let size = startSize;
    context.font = weight + " " + size + "px Arial";
    while (context.measureText(text).width > maxWidth && size > minSize) {
      size -= 2;
      context.font = weight + " " + size + "px Arial";
    }
    return size;
  }

  function wrapPosterText(context, text, maxWidth, startSize) {
    let size = startSize;
    let lines = [];

    while (size >= 23) {
      context.font = "400 " + size + "px Arial";
      lines = [];
      let line = "";

      String(text || "").trim().split(/\\s+/).forEach((word) => {
        const candidate = line ? line + " " + word : word;
        if (line && context.measureText(candidate).width > maxWidth) {
          lines.push(line);
          line = word;
        } else {
          line = candidate;
        }
      });
      if (line) lines.push(line);

      if (lines.length <= 5) break;
      size -= 2;
    }

    return { lines, size };
  }

  function isHomeScreenApp() {
    return window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true;
  }

  function showSaveImagePreview(blob, filename) {
    const existing = document.getElementById("birthday-save-preview");
    if (existing) existing.remove();

    const objectUrl = URL.createObjectURL(blob);
    const overlay = document.createElement("div");
    overlay.id = "birthday-save-preview";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "Save birthday poster");
    overlay.style.cssText = "position:fixed;inset:0;z-index:99999;background:rgba(28,18,38,.94);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:18px;overflow:auto;";

    const close = document.createElement("button");
    close.type = "button";
    close.textContent = "Close";
    close.style.cssText = "align-self:flex-end;border:0;border-radius:22px;background:#fff;color:#39244f;font-weight:700;padding:11px 18px;font-size:15px;margin-bottom:12px;";
    close.addEventListener("click", () => {
      URL.revokeObjectURL(objectUrl);
      overlay.remove();
    });

    const instruction = document.createElement("p");
    instruction.textContent = "Press and hold the poster, then choose Save to Photos or Save to Files.";
    instruction.style.cssText = "max-width:520px;color:#fff;text-align:center;font:600 16px/1.5 Arial,sans-serif;margin:0 0 14px;";

    const image = document.createElement("img");
    image.src = objectUrl;
    image.alt = filename;
    image.style.cssText = "display:block;max-width: min(100%, 520px);max-height:72vh;object-fit:contain;border-radius:12px;background:#fff;";

    overlay.append(close, instruction, image);
    overlay.addEventListener("click", (event) => {
      if (event.target === overlay) {
        URL.revokeObjectURL(objectUrl);
        overlay.remove();
      }
    });
    document.body.appendChild(overlay);
    close.focus();
  }

  async function downloadPost(index) {
    const post = currentPosts[index];
    if (!post) return;

    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (!context) {
      alert("Your browser cannot create the birthday image. Please try another browser.");
      return;
    }

    const width = 1080;
    const height = 1350;
    canvas.width = width;
    canvas.height = height;

    // A stable name/date seed gives every birthday its own repeatable design.
    const seedText = String(post.name || "Birthday Star") + "|" + String(post.date || "");
    let seed = 2166136261;
    for (let i = 0; i < seedText.length; i += 1) {
      seed ^= seedText.charCodeAt(i);
      seed = Math.imul(seed, 16777619);
    }
    seed >>>= 0;

    const designs = [
      { name: "Rose Gold Editorial", layout: "editorial", bg: "#fff0f5", panel: "#fffdfd", ink: "#44284f", accent: "#d83f83", soft: "#f8d5e3", detail: "#b47a33" },
      { name: "Cobalt Pop", layout: "split", bg: "#eaf3ff", panel: "#ffffff", ink: "#14284d", accent: "#1769d2", soft: "#c9e1ff", detail: "#f0a72f" },
      { name: "Midnight Luxe", layout: "midnight", bg: "#171a32", panel: "#242846", ink: "#fff7e8", accent: "#e8b85f", soft: "#42456c", detail: "#f18baa" },
      { name: "Botanical Garden", layout: "garden", bg: "#edf4e9", panel: "#fffdf5", ink: "#254a3b", accent: "#b15e78", soft: "#d8e5ce", detail: "#b38b43" },
      { name: "Retro Confetti", layout: "retro", bg: "#fff0cf", panel: "#fffaf0", ink: "#592a45", accent: "#e54c43", soft: "#ffd99c", detail: "#326e69" },
      { name: "Lavender Minimal", layout: "minimal", bg: "#f0eaff", panel: "#fffefe", ink: "#40305f", accent: "#7956c8", soft: "#ded2fa", detail: "#d28aa8" },
      { name: "Jaipur Floral Palace", layout: "jaipur", bg: "#fff3e2", panel: "#fffaf1", ink: "#54284f", accent: "#d62f76", soft: "#f8d5d7", detail: "#bd873a" }
    ];
    const requestedStyle = post.poster_style;
    const design = designs.find((item) => item.layout === requestedStyle) || designs[seed % designs.length];
    const name = String(post.name || "Birthday Star");
    const photo = document.querySelectorAll(".photo")[index];
    const hasPhoto = photo && photo.complete && photo.naturalWidth > 0;

    function roundedBox(x, y, w, h, radius, fill, stroke) {
      roundedRect(context, x, y, w, h, radius);
      context.fillStyle = fill;
      context.fill();
      if (stroke) {
        context.strokeStyle = stroke;
        context.lineWidth = 3;
        context.stroke();
      }
    }

    function drawPhoto(x, y, w, h, shape) {
      context.save();
      if (shape === "circle") {
        context.beginPath();
        context.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
        context.clip();
      } else {
        roundedRect(context, x, y, w, h, shape === "square" ? 12 : 34);
        context.clip();
      }

      const fallback = context.createLinearGradient(x, y, x + w, y + h);
      fallback.addColorStop(0, design.soft);
      fallback.addColorStop(1, design.accent);
      context.fillStyle = fallback;
      context.fillRect(x, y, w, h);

      if (hasPhoto) {
        const scale = Math.max(w / photo.naturalWidth, h / photo.naturalHeight);
        const cropW = w / scale;
        const cropH = h / scale;
        const sx = (photo.naturalWidth - cropW) / 2;
        const sy = (photo.naturalHeight - cropH) / 2;
        context.drawImage(photo, sx, sy, cropW, cropH, x, y, w, h);
      } else {
        context.fillStyle = "#ffffff";
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.font = "700 150px Arial";
        context.fillText(name.trim().charAt(0).toUpperCase(), x + w / 2, y + h / 2);
      }
      context.restore();
    }

    function drawMessage(x, y, maxWidth, maxHeight, align) {
      const words = String(post.message || "Wishing you the happiest birthday!").trim().split(/\s+/);
      let chosenSize = 28;
      let lines = [];

      for (let size = 28; size >= 18; size -= 1) {
        context.font = "400 " + size + "px Arial";
        const nextLines = [];
        let line = "";

        words.forEach((word) => {
          const candidate = line ? line + " " + word : word;
          if (line && context.measureText(candidate).width > maxWidth) {
            nextLines.push(line);
            line = word;
          } else {
            line = candidate;
          }
        });
        if (line) nextLines.push(line);

        const lineHeight = size + 13;
        if (nextLines.length * lineHeight <= maxHeight) {
          chosenSize = size;
          lines = nextLines;
          break;
        }
        if (size === 18) {
          chosenSize = size;
          lines = nextLines;
        }
      }

      context.font = "400 " + chosenSize + "px Arial";
      context.fillStyle = design.ink;
      context.textAlign = align || "center";
      context.textBaseline = "top";
      const lineHeight = chosenSize + 13;
      lines.forEach((line, lineIndex) => {
        context.fillText(line, x, y + lineIndex * lineHeight);
      });
    }

    function drawName(x, y, maxWidth, maxSize, align) {
      const nameSize = fitText(context, name.toUpperCase(), maxWidth, maxSize, 34, "700");
      context.font = "700 " + nameSize + "px Arial";
      context.fillStyle = design.accent;
      context.textAlign = align || "center";
      context.textBaseline = "middle";
      context.fillText(name.toUpperCase(), x, y);
    }

    function drawDate(x, y, maxWidth) {
      const label = displayDate(post.date).toUpperCase();
      context.font = "700 22px Arial";
      context.textBaseline = "middle";
      context.textAlign = "center";
      const pillWidth = Math.min(maxWidth, Math.max(300, context.measureText(label).width + 90));
      roundedBox(x - pillWidth / 2, y - 29, pillWidth, 58, 29, design.soft, null);
      context.fillStyle = design.ink;
      context.fillText(label, x, y);
    }

    context.fillStyle = design.bg;
    context.fillRect(0, 0, width, height);
    context.save();
    context.shadowColor = design.layout === "midnight" ? "rgba(0,0,0,.35)" : "rgba(50,30,60,.13)";
    context.shadowBlur = 30;
    context.shadowOffsetY = 12;
    roundedBox(34, 34, 1012, 1282, 38, design.panel, null);
    context.restore();
    roundedBox(34, 34, 1012, 1282, 38, design.panel, design.soft);

    if (design.layout === "editorial") {
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.font = "700 21px Arial";
      context.fillStyle = design.detail;
      context.fillText("A CELEBRATION MADE FOR YOU", 540, 105);
      context.font = "700 72px Arial";
      context.fillStyle = design.ink;
      context.fillText("HAPPY BIRTHDAY", 540, 210);
      drawName(540, 300, 870, 76, "center");
      context.strokeStyle = design.soft;
      context.lineWidth = 8;
      context.beginPath();
      context.moveTo(350, 355);
      context.lineTo(730, 355);
      context.stroke();
      roundedBox(132, 390, 816, 430, 34, "#ffffff", design.soft);
      drawPhoto(148, 406, 784, 398, "rounded");
      drawMessage(540, 865, 850, 220, "center");
      drawDate(540, 1155, 540);
      context.fillStyle = design.detail;
      context.font = "700 20px Arial";
      context.fillText("MAKE A WISH  •  ENJOY YOUR DAY", 540, 1250);
    } else if (design.layout === "split") {
      context.fillStyle = design.accent;
      context.fillRect(34, 34, 1012, 18);
      context.textAlign = "left";
      context.textBaseline = "middle";
      context.font = "700 24px Arial";
      context.fillStyle = design.detail;
      context.fillText("TODAY IS ALL ABOUT YOU", 90, 125);
      context.font = "700 76px Arial";
      context.fillStyle = design.ink;
      context.fillText("HAPPY", 90, 240);
      context.fillText("BIRTHDAY!", 90, 325);
      drawName(90, 405, 900, 49, "left");
      roundedBox(72, 480, 455, 590, 28, "#ffffff", design.soft);
      drawPhoto(88, 496, 423, 558, "rounded");
      drawMessage(565, 530, 405, 460, "left");
      drawDate(540, 1150, 780);
      context.fillStyle = design.detail;
      context.textAlign = "center";
      context.font = "700 20px Arial";
      context.fillText("CAKE  •  LAUGHTER  •  GOOD MEMORIES", 540, 1250);
    } else if (design.layout === "midnight") {
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.font = "700 23px Arial";
      context.fillStyle = design.detail;
      context.fillText("TONIGHT, THE STARS ARE YOURS", 540, 112);
      context.font = "400 68px Georgia";
      context.fillStyle = design.ink;
      context.fillText("A VERY HAPPY", 540, 215);
      context.font = "700 88px Georgia";
      context.fillStyle = design.accent;
      context.fillText("BIRTHDAY", 540, 305);
      drawName(540, 385, 880, 58, "center");
      context.save();
      context.shadowColor = design.accent;
      context.shadowBlur = 32;
      roundedBox(230, 440, 620, 430, 32, design.soft, design.detail);
      context.restore();
      drawPhoto(248, 458, 584, 394, "rounded");
      drawMessage(540, 915, 850, 215, "center");
      drawDate(540, 1185, 560);
      context.fillStyle = design.detail;
      context.font = "700 20px Arial";
      context.fillText("SHINE BRIGHT • THIS DAY IS YOURS", 540, 1265);
    } else if (design.layout === "garden") {
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.font = "700 22px Arial";
      context.fillStyle = design.detail;
      context.fillText("A LITTLE MORE MAGIC FOR YOUR DAY", 540, 112);
      context.font = "700 80px Georgia";
      context.fillStyle = design.ink;
      context.fillText("Happy Birthday", 540, 225);
      drawName(540, 320, 850, 72, "center");
      context.beginPath();
      context.arc(540, 650, 238, 0, Math.PI * 2);
      context.strokeStyle = design.soft;
      context.lineWidth = 26;
      context.stroke();
      drawPhoto(330, 440, 420, 420, "circle");
      drawMessage(540, 900, 830, 210, "center");
      drawDate(540, 1172, 560);
      context.fillStyle = design.accent;
      context.font = "400 28px Georgia";
      context.fillText("Bloom, sparkle and enjoy every moment", 540, 1265);
    } else if (design.layout === "retro") {
      context.save();
      context.translate(540, 170);
      context.rotate(-0.045);
      roundedBox(-390, -64, 780, 128, 8, design.accent, null);
      context.fillStyle = "#fffaf0";
      context.font = "900 67px Arial";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText("IT'S YOUR DAY!", 0, 0);
      context.restore();
      drawName(540, 315, 880, 82, "center");
      context.save();
      context.translate(540, 610);
      context.rotate(0.025);
      roundedBox(-420, -230, 840, 460, 22, design.soft, design.detail);
      context.restore();
      drawPhoto(140, 400, 800, 420, "square");
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.font = "900 31px Arial";
      context.fillStyle = design.detail;
      context.fillText("GOOD TIMES START NOW", 540, 895);
      drawMessage(540, 940, 850, 190, "center");
      drawDate(540, 1180, 560);
      context.fillStyle = design.accent;
      context.font = "900 24px Arial";
      context.fillText("PARTY • LAUGH • REPEAT", 540, 1260);
    } else if (design.layout === "jaipur") {
      // Jaipur-inspired floral poster: ornate arch, framed portrait and palace silhouette.
      context.textAlign = "center";
      context.textBaseline = "middle";

      // Delicate double border and arch.
      roundedBox(52, 52, 976, 1246, 26, design.panel, "#e7c99e");
      context.strokeStyle = design.detail;
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(545, 90);
      context.bezierCurveTo(290, 90, 275, 270, 275, 370);
      context.lineTo(275, 890);
      context.bezierCurveTo(275, 1030, 410, 1080, 540, 1080);
      context.bezierCurveTo(670, 1080, 805, 1030, 805, 890);
      context.lineTo(805, 370);
      context.bezierCurveTo(805, 270, 790, 90, 545, 90);
      context.stroke();

      // Floral clusters with small petals.
      function flower(cx, cy, radius, petalColor, centerColor) {
        for (let petal = 0; petal < 8; petal += 1) {
          const angle = (Math.PI * 2 * petal) / 8;
          context.save();
          context.translate(cx + Math.cos(angle) * radius * 0.55, cy + Math.sin(angle) * radius * 0.55);
          context.rotate(angle);
          context.beginPath();
          context.ellipse(0, 0, radius * 0.28, radius * 0.52, 0, 0, Math.PI * 2);
          context.fillStyle = petalColor;
          context.fill();
          context.restore();
        }
        context.beginPath();
        context.arc(cx, cy, radius * 0.2, 0, Math.PI * 2);
        context.fillStyle = centerColor;
        context.fill();
      }

      flower(130, 150, 44, "#d92f75", "#e7b54b");
      flower(214, 206, 32, "#ee6b9a", "#c28a3d");
      flower(930, 155, 42, "#d92f75", "#e7b54b");
      flower(855, 225, 30, "#ee6b9a", "#c28a3d");
      flower(120, 1140, 36, "#d92f75", "#e7b54b");
      flower(954, 1135, 36, "#d92f75", "#e7b54b");

      // Top label.
      roundedBox(315, 105, 450, 52, 26, "#fff0f1", "#efc0cb");
      context.fillStyle = design.ink;
      context.font = "700 20px Arial";
      context.fillText("A JAIPUR-INSPIRED CELEBRATION", 540, 131);

      // Portrait frame at left.
      context.save();
      context.translate(300, 520);
      context.rotate(-0.035);
      roundedBox(-205, -260, 410, 520, 12, "#ffffff", "#e8d5bd");
      context.restore();
      drawPhoto(108, 270, 384, 500, "square");

      // Birthday headline and name on the right.
      context.textAlign = "left";
      context.font = "italic 66px Georgia";
      context.fillStyle = design.ink;
      context.fillText("Happy", 570, 310);
      context.fillText("Birthday,", 570, 390);
      drawName(570, 490, 420, 64, "left");

      // Brush-stroke style backing behind the message.
      context.save();
      context.translate(775, 720);
      context.rotate(-0.035);
      roundedBox(-220, -125, 440, 260, 24, "#fce4e2", null);
      context.restore();
      drawMessage(775, 625, 390, 260, "center");

      // Palace silhouette along the bottom.
      context.strokeStyle = "#c7a16b";
      context.lineWidth = 4;
      context.beginPath();
      context.moveTo(100, 1010);
      context.lineTo(980, 1010);
      context.stroke();
      [180, 340, 540, 740, 900].forEach((x, i) => {
        const base = i % 2 === 0 ? 1008 : 1020;
        context.strokeStyle = "#c7a16b";
        context.lineWidth = 3;
        context.beginPath();
        context.moveTo(x - 58, base);
        context.lineTo(x - 58, base - 54);
        context.quadraticCurveTo(x, base - 116, x + 58, base - 54);
        context.lineTo(x + 58, base);
        context.stroke();
        context.beginPath();
        context.arc(x, base - 100, 17, Math.PI, 0);
        context.stroke();
        context.moveTo(x, base - 117);
        context.lineTo(x, base - 145);
        context.stroke();
        context.beginPath();
        context.arc(x, base - 150, 5, 0, Math.PI * 2);
        context.fillStyle = design.detail;
        context.fill();
      });

      drawDate(540, 1150, 620);
      context.fillStyle = design.accent;
      context.font = "italic 31px Georgia";
      context.fillText("Bloom, celebrate and make beautiful memories", 540, 1240);
    } else {
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.font = "700 20px Arial";
      context.fillStyle = design.detail;
      context.fillText("A NOTE FOR YOUR SPECIAL DAY", 540, 112);
      context.font = "700 76px Arial";
      context.fillStyle = design.ink;
      context.fillText("HAPPY BIRTHDAY", 540, 220);
      drawName(540, 315, 880, 70, "center");
      roundedBox(250, 385, 580, 480, 290, design.soft, design.soft);
      drawPhoto(286, 421, 508, 408, "circle");
      drawMessage(540, 910, 850, 215, "center");
      drawDate(540, 1180, 560);
      context.fillStyle = design.accent;
      context.font = "700 22px Arial";
      context.fillText("WITH LOVE, JUST FOR YOU", 540, 1260);
    }

    const safeName = name.replace(/[^a-z0-9-_ ]/gi, "").trim().replace(/\s+/g, "-") || "birthday";
    const filename = safeName + "-birthday-wish.png";

    let dataUrl;
    try {
      dataUrl = canvas.toDataURL("image/png");
    } catch (error) {
      alert("The photo could not be added to the poster. Please check that the photo is hosted on the website or allows image export.");
      return;
    }

    // Regular browser downloads continue to work as before.
    // Installed Home Screen apps use the iOS/OS share sheet to save the PNG.
    if (isHomeScreenApp()) {
      try {
        const base64 = dataUrl.split(",")[1];
        const binary = atob(base64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i += 1) {
          bytes[i] = binary.charCodeAt(i);
        }
        const imageFile = new File([bytes], filename, { type: "image/png" });

        if (navigator.share && navigator.canShare && navigator.canShare({ files: [imageFile] })) {
          // Call share directly from the button interaction to preserve user activation.
          try {
            await navigator.share({
              files: [imageFile],
              title: "Birthday wish for " + name,
              text: "Save or share this birthday poster."
            });
          } catch (shareError) {
            if (shareError && shareError.name !== "AbortError") {
              const blob = new Blob([bytes], { type: "image/png" });
              showSaveImagePreview(blob, filename);
            }
          }
          return;
        }

        const blob = new Blob([bytes], { type: "image/png" });
        showSaveImagePreview(blob, filename);
        return;
      } catch (error) {
        console.error("Home Screen image save failed:", error);
        alert("The poster was created, but this Home Screen app could not open the save menu. Please use Share and choose Save Image, or open the site in Safari.");
        return;
      }
    }

    const link = document.createElement("a");
    link.download = filename;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }
  async function sharePost(index) {
    const post = currentPosts[index];
    if (!post) return;

    const url = window.location.href;
    const text = "Happy Birthday, " + post.name + "! " + post.message;

    if (navigator.share) {
      try {
        await navigator.share({
          title: "Happy Birthday, " + post.name,
          text,
          url
        });
      } catch (error) {
        // The visitor may close the native share sheet; that is not an error.
      }
      return;
    }

    try {
      await navigator.clipboard.writeText(text + " " + url);
      alert("Birthday wish copied.");
    } catch (error) {
      alert(text + " " + url);
    }
  }

  async function loadBirthdayPosts() {
    try {
      const dataUrl = new URL("data/current.json", document.baseURI);
      dataUrl.searchParams.set("v", String(Date.now()));
      const response = await fetch(dataUrl.toString(), { cache: "no-store" });

      if (!response.ok) {
        throw new Error("Birthday data request returned HTTP " + response.status);
      }

      const data = await response.json();
      if (!data || !Array.isArray(data.posts)) {
        throw new Error("The birthday data file does not contain a posts list.");
      }

      render(data.posts);
    } catch (error) {
      console.error("Birthday post loading failed:", error);
      showEmpty("We couldn't load the birthday wish. Please refresh this page. " + (error.message || ""));
    }
  }

  if (postsRoot) {
    loadBirthdayPosts();
  } else {
    console.error("The birthday posts section was not found in the page.");
  }
})();
