(function (global) {
  "use strict";

  const WIDTH = 1080;
  const HEIGHT = 1350;

  function fitText(context, text, maxWidth, startSize, minSize, weight) {
    let size = startSize;
    context.font = weight + " " + size + "px Georgia";
    while (context.measureText(text).width > maxWidth && size > minSize) {
      size -= 2;
      context.font = weight + " " + size + "px Georgia";
    }
    return size;
  }

  function loadImage(url) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("Unable to load poster artwork."));
      image.src = url;
    });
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

  function wrapText(context, text, maxWidth, font) {
    context.font = font;
    const words = String(text || "").trim().split(/\s+/);
    const lines = [];
    let line = "";
    words.forEach((word) => {
      const candidate = line ? line + " " + word : word;
      if (line && context.measureText(candidate).width > maxWidth) {
        lines.push(line);
        line = word;
      } else {
        line = candidate;
      }
    });
    if (line) lines.push(line);
    return lines;
  }

  async function render(post, photo) {
    const canvas = document.createElement("canvas");
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Your browser cannot create a birthday image.");

    const backgroundUrl = new URL("assets/jaipur-poster-background.svg", document.baseURI).toString();
    const background = await loadImage(backgroundUrl);
    context.drawImage(background, 0, 0, WIDTH, HEIGHT);

    const name = String(post.name || "Birthday Star");
    const accent = "#d73578";
    const ink = "#4b233e";
    const gold = "#b7833f";

    // Fit the real photograph precisely into the illustrated, tilted frame.
    context.save();
    context.beginPath();
    context.moveTo(58, 307);
    context.lineTo(500, 275);
    context.lineTo(535, 820);
    context.lineTo(93, 850);
    context.closePath();
    context.clip();

    if (photo && photo.complete && photo.naturalWidth > 0) {
      const x = 55;
      const y = 272;
      const w = 485;
      const h = 585;
      const scale = Math.max(w / photo.naturalWidth, h / photo.naturalHeight);
      const drawW = photo.naturalWidth * scale;
      const drawH = photo.naturalHeight * scale;
      context.drawImage(photo, x + (w - drawW) / 2, y + (h - drawH) / 2, drawW, drawH);
    } else {
      const fallback = context.createLinearGradient(60, 300, 520, 850);
      fallback.addColorStop(0, "#f7cadd");
      fallback.addColorStop(1, "#ded2f4");
      context.fillStyle = fallback;
      context.fillRect(55, 272, 485, 585);
      context.fillStyle = accent;
      context.font = "bold 170px Georgia";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(name.trim().charAt(0).toUpperCase(), 300, 565);
    }
    context.restore();

    // The brand, greeting, name, message and date are always rendered here.
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = ink;
    context.font = "bold 35px Georgia";
    context.fillText("FBS WISHES", 800, 100);

    context.font = "italic 80px Georgia";
    context.fillText("Happy", 805, 204);
    context.fillText("Birthday,", 805, 286);

    const nameFontSize = fitText(context, name + "!", 420, 110, 52, "bold italic");
    context.font = "bold italic " + nameFontSize + "px Georgia";
    context.fillStyle = accent;
    context.fillText(name + "!", 805, 378);

    context.beginPath();
    context.moveTo(655, 430);
    context.quadraticCurveTo(805, 454, 955, 430);
    context.strokeStyle = gold;
    context.lineWidth = 4;
    context.stroke();

    // The full message stays inside the pink illustrated panel.
    let messageSize = 27;
    let messageLines = [];
    for (let size = 27; size >= 18; size -= 1) {
      const candidate = wrapText(context, post.message, 382, "italic " + size + "px Georgia");
      if (candidate.length * (size + 13) <= 330 || size === 18) {
        messageSize = size;
        messageLines = candidate;
        break;
      }
    }
    context.font = "italic " + messageSize + "px Georgia";
    context.fillStyle = ink;
    context.textAlign = "center";
    context.textBaseline = "top";
    const lineHeight = messageSize + 13;
    const messageTop = 512 + Math.max(0, (330 - messageLines.length * lineHeight) / 2);
    messageLines.forEach((line, lineIndex) => {
      context.fillText(line, 815, messageTop + lineIndex * lineHeight);
    });

    const dateLabel = displayDate(post.date).toUpperCase();
    context.font = "bold 30px Georgia";
    context.fillStyle = ink;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(dateLabel, 792, 1224);

    return canvas;
  }

  global.BirthdayPosterRenderer = Object.freeze({ render });
})(window);
