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
      const photo = makeElement("img", "photo");
      photo.crossOrigin = "anonymous";
      photo.src = post.photo || "";
      photo.alt = "";
      photo.loading = "eager";
      photo.decoding = "async";
      photo.setAttribute("aria-hidden", "true");
      photo.style.display = "none";
      actionCell.appendChild(photo);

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

    const photo = document.querySelectorAll(".photo")[index];
    if (photo && !photo.complete) {
      await Promise.race([
        new Promise((resolve) => {
          photo.addEventListener("load", resolve, { once: true });
          photo.addEventListener("error", resolve, { once: true });
        }),
        new Promise((resolve) => setTimeout(resolve, 9000))
      ]);
    }

    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (!context) {
      alert("Your browser cannot create the birthday image. Please try another browser.");
      return;
    }
    canvas.width = 1080;
    canvas.height = 1350;

    // Each person gets a stable colour treatment, based on their name and date.
    const seedText = String(post.name || "Birthday Star") + "|" + String(post.date || "");
    let seed = 2166136261;
    for (let i = 0; i < seedText.length; i += 1) {
      seed ^= seedText.charCodeAt(i);
      seed = Math.imul(seed, 16777619);
    }
    seed >>>= 0;

    const palettes = [
      { accent: "#d73578", ink: "#4b233e", gold: "#b7833f", tint: null },
      { accent: "#8751b8", ink: "#39264f", gold: "#b78a55", tint: "rgba(150,112,210,.11)" },
      { accent: "#c95c64", ink: "#522e45", gold: "#ba884b", tint: "rgba(230,128,120,.10)" },
      { accent: "#397d76", ink: "#244d48", gold: "#b38a4d", tint: "rgba(98,155,139,.12)" }
    ];
    const paletteIndex = post.poster_style === "jaipur" ? 0 : seed % palettes.length;
    const palette = palettes[paletteIndex];

    // Load the illustrated background from the same GitHub Pages site.
    const background = new Image();
    background.src = new URL("assets/jaipur-poster-background.svg", document.baseURI).toString();
    try {
      if (background.decode) {
        await background.decode();
      } else {
        await new Promise((resolve, reject) => {
          background.onload = resolve;
          background.onerror = () => reject(new Error("Poster background could not be loaded."));
        });
      }
    } catch (error) {
      console.error("Poster background failed:", error);
      alert("The illustrated poster template could not be loaded. Please refresh the website and try again.");
      return;
    }

    context.drawImage(background, 0, 0, 1080, 1350);
    if (palette.tint) {
      context.save();
      context.globalCompositeOperation = "soft-light";
      context.fillStyle = palette.tint;
      context.fillRect(0, 0, 1080, 1350);
      context.restore();
    }

    // Place the actual birthday photo into the tilted Polaroid frame.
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
      context.fillStyle = palette.accent;
      context.font = "bold 170px Georgia";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(String(post.name || "B").trim().charAt(0).toUpperCase(), 300, 565);
    }
    context.restore();

    // Brand and greeting.
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = palette.ink;
    context.font = "bold 35px Georgia";
    context.fillText("FBS WISHES", 800, 100);

    context.font = "italic 80px Georgia";
    context.fillText("Happy", 805, 204);
    context.fillText("Birthday,", 805, 286);

    const name = String(post.name || "Birthday Star");
    const nameFontSize = fitText(context, name + "!", 420, 110, 52, "italic bold");
    context.font = "italic bold " + nameFontSize + "px Georgia";
    context.fillStyle = palette.accent;
    context.fillText(name + "!", 805, 378);

    context.beginPath();
    context.moveTo(655, 430);
    context.quadraticCurveTo(805, 454, 955, 430);
    context.strokeStyle = palette.gold;
    context.lineWidth = 4;
    context.stroke();

    // Keep the complete personal message inside the blush panel.
    const message = String(post.message || "Wishing you the happiest birthday!");
    const words = message.trim().split(/\s+/);
    let messageSize = 27;
    let messageLines = [];
    const messageWidth = 382;
    const messageHeight = 330;

    for (let size = 27; size >= 20; size -= 1) {
      context.font = "italic " + size + "px Georgia";
      const lines = [];
      let line = "";
      words.forEach((word) => {
        const candidate = line ? line + " " + word : word;
        if (line && context.measureText(candidate).width > messageWidth) {
          lines.push(line);
          line = word;
        } else {
          line = candidate;
        }
      });
      if (line) lines.push(line);

      if (lines.length * (size + 13) <= messageHeight) {
        messageSize = size;
        messageLines = lines;
        break;
      }
      if (size === 20) {
        messageSize = size;
        messageLines = lines;
      }
    }

    context.font = "italic " + messageSize + "px Georgia";
    context.fillStyle = palette.ink;
    context.textAlign = "center";
    context.textBaseline = "top";
    const lineHeight = messageSize + 13;
    const messageTop = 512 + Math.max(0, (messageHeight - messageLines.length * lineHeight) / 2);
    messageLines.forEach((line, lineIndex) => {
      context.fillText(line, 815, messageTop + lineIndex * lineHeight);
    });

    // Date in the illustrated ribbon.
    const dateLabel = displayDate(post.date).toUpperCase();
    context.font = "bold 30px Georgia";
    context.fillStyle = palette.ink;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(dateLabel, 792, 1224);

    const safeName = name.replace(/[^a-z0-9-_ ]/gi, "").trim().replace(/\s+/g, "-") || "birthday";
    const filename = safeName + "-birthday-wish.png";

    let dataUrl;
    try {
      dataUrl = canvas.toDataURL("image/png");
    } catch (error) {
      console.error("Poster export failed:", error);
      alert("The photo could not be added to the poster. Please check that the photo is hosted on the website or allows image export.");
      return;
    }

    // Installed Home Screen apps open the native share/save sheet.
    if (isHomeScreenApp()) {
      try {
        const base64 = dataUrl.split(",")[1];
        const binary = atob(base64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
        const imageFile = new File([bytes], filename, { type: "image/png" });

        if (navigator.share && navigator.canShare && navigator.canShare({ files: [imageFile] })) {
          try {
            await navigator.share({
              files: [imageFile],
              title: "Birthday wish for " + name,
              text: "Save or share this birthday poster."
            });
          } catch (shareError) {
            if (shareError && shareError.name !== "AbortError") {
              showSaveImagePreview(new Blob([bytes], { type: "image/png" }), filename);
            }
          }
          return;
        }

        showSaveImagePreview(new Blob([bytes], { type: "image/png" }), filename);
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
