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

  function downloadPost(index) {
    const post = currentPosts[index];
    if (!post) return;

    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (!context) {
      alert("Your browser cannot create the birthday image. Please try another browser.");
      return;
    }

    canvas.width = 1080;
    canvas.height = 1350;

    // Soft editorial background and framed poster.
    const background = context.createLinearGradient(0, 0, 1080, 1350);
    background.addColorStop(0, "#fff1f5");
    background.addColorStop(0.52, "#fffaf3");
    background.addColorStop(1, "#eee8ff");
    context.fillStyle = background;
    context.fillRect(0, 0, 1080, 1350);

    context.save();
    context.shadowColor = "rgba(76, 42, 91, 0.12)";
    context.shadowBlur = 28;
    context.shadowOffsetY = 12;
    roundedRect(context, 38, 38, 1004, 1274, 42);
    context.fillStyle = "#fffdfc";
    context.fill();
    context.restore();

    roundedRect(context, 38, 38, 1004, 1274, 42);
    context.strokeStyle = "#f0dce8";
    context.lineWidth = 3;
    context.stroke();

    // Small decorative details keep the design festive without crowding it.
    const ornaments = [
      [104, 112, "#ef6c9f"], [976, 112, "#8b73d6"],
      [92, 1264, "#edb84d"], [988, 1264, "#7c70cb"]
    ];
    ornaments.forEach(([x, y, color]) => {
      context.beginPath();
      context.arc(x, y, 8, 0, Math.PI * 2);
      context.fillStyle = color;
      context.fill();
      context.beginPath();
      context.arc(x + 16, y - 15, 4, 0, Math.PI * 2);
      context.fillStyle = color;
      context.fill();
    });

    // Header label.
    roundedRect(context, 300, 92, 480, 54, 27);
    context.fillStyle = "#fff1f6";
    context.fill();
    context.strokeStyle = "#f3bfd3";
    context.lineWidth = 2;
    context.stroke();

    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = "#bd477d";
    context.font = "700 22px Arial";
    context.fillText("A CELEBRATION MADE FOR YOU", 540, 119);

    // Strong headline and a name that remains the focus.
    context.fillStyle = "#49316b";
    context.font = "700 76px Arial";
    context.fillText("HAPPY BIRTHDAY", 540, 232);

    const name = String(post.name || "Birthday Star");
    const nameSize = fitText(context, name.toUpperCase(), 860, 84, 46, "700");
    context.font = "700 " + nameSize + "px Arial";
    context.fillStyle = "#e34e91";
    context.fillText(name.toUpperCase(), 540, 334);

    // Underline accent.
    context.beginPath();
    context.moveTo(380, 382);
    context.quadraticCurveTo(540, 398, 700, 382);
    context.strokeStyle = "#f3bfd3";
    context.lineWidth = 7;
    context.lineCap = "round";
    context.stroke();

    // Large photograph with a neat white frame.
    const photoX = 145;
    const photoY = 430;
    const photoW = 790;
    const photoH = 430;

    context.save();
    context.shadowColor = "rgba(66, 43, 82, 0.18)";
    context.shadowBlur = 24;
    context.shadowOffsetY = 12;
    roundedRect(context, photoX, photoY, photoW, photoH, 30);
    context.fillStyle = "#ffffff";
    context.fill();
    context.restore();

    const photo = document.querySelectorAll(".photo")[index];
    const hasPhoto = photo && photo.complete && photo.naturalWidth > 0;

    context.save();
    roundedRect(context, photoX + 9, photoY + 9, photoW - 18, photoH - 18, 24);
    context.clip();

    const photoFallback = context.createLinearGradient(photoX, photoY, photoX + photoW, photoY + photoH);
    photoFallback.addColorStop(0, "#f7cadd");
    photoFallback.addColorStop(1, "#dcd3f7");
    context.fillStyle = photoFallback;
    context.fillRect(photoX, photoY, photoW, photoH);

    if (hasPhoto) {
      const scale = Math.max((photoW - 18) / photo.naturalWidth, (photoH - 18) / photo.naturalHeight);
      const cropW = (photoW - 18) / scale;
      const cropH = (photoH - 18) / scale;
      const sx = (photo.naturalWidth - cropW) / 2;
      const sy = (photo.naturalHeight - cropH) / 2;
      context.drawImage(photo, sx, sy, cropW, cropH, photoX + 9, photoY + 9, photoW - 18, photoH - 18);
    } else {
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillStyle = "#ffffff";
      context.font = "700 112px Arial";
      context.fillText(name.trim().charAt(0).toUpperCase(), 540, 640);
    }
    context.restore();

    // Personal message on a clean, readable panel.
    context.fillStyle = "#493d5d";
    const messageLayout = wrapPosterText(
      context,
      post.message || "Wishing you the happiest birthday!",
      820,
      32
    );
    context.font = "400 " + messageLayout.size + "px Arial";
    const lineHeight = messageLayout.size + 14;
    const messageStartY = 940;
    messageLayout.lines.forEach((line, lineIndex) => {
      context.fillText(line, 540, messageStartY + lineIndex * lineHeight);
    });

    // Date pill and closing line.
    const dateLabel = displayDate(post.date).toUpperCase();
    roundedRect(context, 320, 1160, 440, 62, 31);
    context.fillStyle = "#fff1f6";
    context.fill();
    context.strokeStyle = "#f0c5d7";
    context.lineWidth = 2;
    context.stroke();

    context.fillStyle = "#bd477d";
    context.font = "700 24px Arial";
    context.fillText("🎂  " + dateLabel, 540, 1191);

    context.fillStyle = "#8a7897";
    context.font = "700 18px Arial";
    context.fillText("MAKE A WISH  •  ENJOY YOUR DAY  •  SHARE THE LOVE", 540, 1270);

    const link = document.createElement("a");
    link.download = name.replace(/[^a-z0-9-_ ]/gi, "").trim().replace(/\\s+/g, "-") + "-birthday-wish.png";
    link.href = canvas.toDataURL("image/png");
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
