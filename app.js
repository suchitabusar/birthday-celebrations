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
      showEmpty("No birthday wishes are published right now.");
      return;
    }

    const wrapper = makeElement("div", "birthday-table-wrap");
    const table = makeElement("table", "birthday-table");
    table.setAttribute("aria-label", "Birthday list");
    const thead = document.createElement("thead");
    const headerRow = document.createElement("tr");

    ["Name", "Date of Birth", "Download"].forEach((label) => {
      headerRow.appendChild(makeElement("th", "", label));
    });
    thead.appendChild(headerRow);

    const tbody = document.createElement("tbody");
    currentPosts.forEach((post, index) => {
      const row = document.createElement("tr");
      row.appendChild(makeElement("td", "birthday-name", post.name || "Birthday Star"));
      row.appendChild(makeElement("td", "birthday-date", displayDate(post.date)));

      const actionCell = makeElement("td", "birthday-download-cell");
      const download = makeElement("a", "birthday-download-link", "Download poster");
      download.href = "#";
      download.setAttribute("aria-label", "Download birthday poster for " + (post.name || "Birthday Star"));
      download.addEventListener("click", (event) => {
        event.preventDefault();
        downloadPost(index);
      });
      actionCell.appendChild(download);

      // Keep the source image available to the poster generator without showing it publicly.
      if (post.photo) {
        const photo = makeElement("img", "photo");
        photo.crossOrigin = "anonymous";
        photo.src = post.photo;
        photo.alt = "";
        photo.loading = "eager";
        photo.decoding = "async";
        photo.setAttribute("aria-hidden", "true");
        photo.style.display = "none";
        actionCell.appendChild(photo);
      }

      row.appendChild(actionCell);
      tbody.appendChild(row);
    });

    table.append(thead, tbody);
    wrapper.appendChild(table);
    postsRoot.appendChild(wrapper);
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
    if (photo && !photo.complete) {
      await Promise.race([
        new Promise((resolve) => {
          photo.addEventListener("load", resolve, { once: true });
          photo.addEventListener("error", resolve, { once: true });
        }),
        new Promise((resolve) => setTimeout(resolve, 7000))
      ]);
    }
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
      context.fillText("FBS WISHES", 540, 105);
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
      context.fillText("FBS WISHES", 90, 125);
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
      context.fillText("FBS WISHES", 540, 112);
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
      context.fillText("FBS WISHES", 540, 112);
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
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillStyle = design.detail;
      context.font = "700 22px Arial";
      context.fillText("FBS WISHES", 540, 82);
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
      // Premium Jaipur floral layout: one strong portrait, clear name and readable message.
      context.textAlign = "center";
      context.textBaseline = "middle";

      // Warm paper backdrop with a fine double border.
      roundedBox(52, 52, 976, 1246, 30, "#fffaf1", "#e6c99b");
      roundedRect(context, 68, 68, 944, 1214, 22);
      context.strokeStyle = "#f1dfc2";
      context.lineWidth = 2;
      context.stroke();

      // Soft ornamental arch behind the title, kept deliberately subtle.
      context.beginPath();
      context.moveTo(220, 395);
      context.bezierCurveTo(220, 180, 365, 110, 540, 110);
      context.bezierCurveTo(715, 110, 860, 180, 860, 395);
      context.strokeStyle = "#ecd7b2";
      context.lineWidth = 3;
      context.stroke();

      // Hand-drawn floral corner ornaments.
      function flower(cx, cy, radius, petalColor, centerColor) {
        for (let petal = 0; petal < 8; petal += 1) {
          const angle = (Math.PI * 2 * petal) / 8;
          context.save();
          context.translate(cx + Math.cos(angle) * radius * 0.55, cy + Math.sin(angle) * radius * 0.55);
          context.rotate(angle);
          context.beginPath();
          context.ellipse(0, 0, radius * 0.27, radius * 0.48, 0, 0, Math.PI * 2);
          context.fillStyle = petalColor;
          context.fill();
          context.restore();
        }
        context.beginPath();
        context.arc(cx, cy, radius * 0.19, 0, Math.PI * 2);
        context.fillStyle = centerColor;
        context.fill();
      }

      function leaf(x, y, rotation, color) {
        context.save();
        context.translate(x, y);
        context.rotate(rotation);
        context.beginPath();
        context.ellipse(0, 0, 11, 24, 0, 0, Math.PI * 2);
        context.fillStyle = color;
        context.fill();
        context.restore();
      }

      flower(126, 132, 34, "#d94b7d", "#d6a64f");
      flower(185, 186, 23, "#efa0b3", "#d6a64f");
      flower(954, 132, 34, "#d94b7d", "#d6a64f");
      flower(895, 186, 23, "#efa0b3", "#d6a64f");
      leaf(142, 195, -0.65, "#9aaa7a");
      leaf(915, 202, 0.65, "#9aaa7a");

      // Header and headline.
      roundedBox(330, 105, 420, 48, 24, "#fff0f2", "#edc6ca");
      context.fillStyle = design.ink;
      context.font = "700 19px Arial";
      context.fillText("FBS WISHES", 540, 129);

      context.fillStyle = design.ink;
      context.font = "italic 76px Georgia";
      context.fillText("Happy Birthday", 540, 220);

      const nameSize = fitText(context, name, 850, 88, 42, "700");
      context.font = "700 " + nameSize + "px Arial";
      context.fillStyle = design.accent;
      context.fillText(name, 540, 318);

      // Small gold divider.
      context.beginPath();
      context.moveTo(365, 365);
      context.lineTo(715, 365);
      context.strokeStyle = design.detail;
      context.lineWidth = 3;
      context.stroke();
      context.beginPath();
      context.arc(540, 365, 7, 0, Math.PI * 2);
      context.fillStyle = design.accent;
      context.fill();

      // Large, centred portrait in a clean white photo frame.
      const frameX = 265;
      const frameY = 400;
      const frameW = 550;
      const frameH = 445;

      context.save();
      context.shadowColor = "rgba(80, 48, 65, 0.18)";
      context.shadowBlur = 26;
      context.shadowOffsetY = 12;
      roundedBox(frameX, frameY, frameW, frameH, 28, "#ffffff", null);
      context.restore();

      roundedRect(context, frameX + 12, frameY + 12, frameW - 24, frameH - 24, 20);
      context.fillStyle = "#f4e7db";
      context.fill();

      if (hasPhoto) {
        // Use contain, not crop, so the birthday person's face is not cut off.
        const inset = 25;
        const maxW = frameW - inset * 2;
        const maxH = frameH - inset * 2;
        const scale = Math.min(maxW / photo.naturalWidth, maxH / photo.naturalHeight);
        const drawW = photo.naturalWidth * scale;
        const drawH = photo.naturalHeight * scale;
        const drawX = frameX + (frameW - drawW) / 2;
        const drawY = frameY + (frameH - drawH) / 2;
        context.save();
        roundedRect(context, frameX + 13, frameY + 13, frameW - 26, frameH - 26, 18);
        context.clip();
        context.drawImage(photo, drawX, drawY, drawW, drawH);
        context.restore();
      } else {
        context.fillStyle = design.accent;
        context.font = "700 150px Georgia";
        context.fillText(name.trim().charAt(0).toUpperCase(), 540, 620);
      }

      // Message sits in its own full-width panel, never over the photograph.
      roundedBox(135, 885, 810, 190, 26, "#fff0f1", "#f1d1d0");
      drawMessage(540, 918, 730, 140, "center");

      // Date and closing line.
      drawDate(540, 1150, 590);
      context.fillStyle = design.accent;
      context.font = "italic 27px Georgia";
      context.fillText("Bloom, celebrate and make beautiful memories", 540, 1240);

      // Small floral accents below the date.
      flower(110, 1195, 24, "#efa0b3", "#d6a64f");
      flower(970, 1195, 24, "#efa0b3", "#d6a64f");
    } else {
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.font = "700 20px Arial";
      context.fillStyle = design.detail;
      context.fillText("FBS WISHES", 540, 112);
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
