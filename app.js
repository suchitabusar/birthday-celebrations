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
      row.appendChild(makeElement("td", "birthday-date", displayDate(post.date_of_birth || post.date)));

      const actionCell = makeElement("td", "birthday-download-cell");
      const download = makeElement("a", "birthday-download-link", "Download poster");
      download.href = "#";
      download.setAttribute("aria-label", "Download birthday poster for " + (post.name || "Birthday Star"));
      download.addEventListener("click", (event) => {
        event.preventDefault();
        downloadPost(index);
      });
      actionCell.appendChild(download);

      // Only load a source portrait for posts that still use the generated-poster fallback.
      if (!post.poster_file_url) {
        const photo = makeElement("img", "photo");
        photo.crossOrigin = "anonymous";
        photo.src = post.photo || "";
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

    const name = String(post.name || "Birthday Star");
    const safeName = name.replace(/[^a-z0-9-_ ]/gi, "").trim().replace(/\\s+/g, "-") || "birthday";
    const filename = safeName + "-birthday-wish.png";

    // Approved posters are served from this website's own origin.
    // Fetching as a Blob makes iPhone Home Screen saving work without a third-party preview redirect.
    if (post.poster_file_url) {
      try {
        const posterUrl = new URL(post.poster_file_url, document.baseURI);
        if (posterUrl.origin !== window.location.origin) {
          throw new Error("The poster file is not hosted on this website.");
        }
        const response = await fetch(posterUrl.toString(), { cache: "no-store" });
        if (response.status === 404) {
          throw new Error("Priya's approved PNG has not been uploaded to the website yet. Add priya-approved-poster.png to the repository's assets folder, then refresh.");
        }
        if (!response.ok) throw new Error("The poster file could not be downloaded (HTTP " + response.status + ").");
        const contentType = (response.headers.get("content-type") || "").toLowerCase();
        if (!contentType.includes("image/png")) {
          throw new Error("The poster link did not return a PNG image.");
        }
        const blob = await response.blob();
        if (!blob.size) throw new Error("The poster file is empty.");

        if (isHomeScreenApp()) {
          const imageFile = new File([blob], filename, { type: "image/png" });
          if (navigator.share && navigator.canShare && navigator.canShare({ files: [imageFile] })) {
            try {
              await navigator.share({
                files: [imageFile],
                title: "Birthday wish for " + name,
                text: "Save or share this birthday poster."
              });
            } catch (shareError) {
              if (shareError && shareError.name !== "AbortError") {
                showSaveImagePreview(blob, filename);
              }
            }
          } else {
            showSaveImagePreview(blob, filename);
          }
          return;
        }

        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.download = filename;
        link.href = objectUrl;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(objectUrl), 30000);
        return;
      } catch (error) {
        console.error("Approved poster download failed:", error);
        alert("The approved poster could not be loaded. Please check your connection and try again. " + (error && error.message ? error.message : ""));
        return;
      }
    }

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

    if (!window.BirthdayPosterRenderer || typeof window.BirthdayPosterRenderer.render !== "function") {
      alert("The poster renderer did not load. Please refresh the page and try again.");
      return;
    }

    let canvas;
    try {
      canvas = await window.BirthdayPosterRenderer.render(post, photo);
    } catch (error) {
      console.error("Birthday poster generation failed:", error);
      alert("The birthday poster could not be created: " + (error && error.message ? error.message : "Please refresh and try again."));
      return;
    }

    let blob;
    try {
      blob = await new Promise((resolve, reject) => {
        canvas.toBlob((result) => result ? resolve(result) : reject(new Error("Image export failed.")), "image/png");
      });
    } catch (error) {
      console.error("Poster export failed:", error);
      alert("The poster could not be saved. Please try again.");
      return;
    }

    if (isHomeScreenApp()) {
      try {
        const imageFile = new File([blob], filename, { type: "image/png" });
        if (navigator.share && navigator.canShare && navigator.canShare({ files: [imageFile] })) {
          try {
            await navigator.share({
              files: [imageFile],
              title: "Birthday wish for " + name,
              text: "Save or share this birthday poster."
            });
          } catch (shareError) {
            if (shareError && shareError.name !== "AbortError") {
              showSaveImagePreview(blob, filename);
            }
          }
          return;
        }
        showSaveImagePreview(blob, filename);
        return;
      } catch (error) {
        console.error("Home Screen image save failed:", error);
        alert("The poster was created, but this Home Screen app could not open the save menu. Please open the website in Safari and use Save Image.");
        return;
      }
    }

    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.download = filename;
    link.href = objectUrl;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 30000);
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
