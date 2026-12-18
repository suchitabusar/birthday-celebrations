(() => {
  "use strict";

  const postsRoot = document.getElementById("posts");
  let currentPosts = [];
  let activePreviewUrl = null;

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

    ["Name", "Date of Birth", "Poster"].forEach((label) => {
      headerRow.appendChild(makeElement("th", "", label));
    });
    thead.appendChild(headerRow);

    const tbody = document.createElement("tbody");
    currentPosts.forEach((post, index) => {
      const row = document.createElement("tr");
      row.appendChild(makeElement("td", "birthday-name", post.name || "Birthday Star"));
      row.appendChild(makeElement("td", "birthday-date", displayDate(post.date_of_birth || post.date)));

      const actionCell = makeElement("td", "birthday-download-cell");
      const preview = makeElement("button", "birthday-download-link", "Preview & Save");
      preview.type = "button";
      preview.setAttribute("aria-label", "Preview and save the exact birthday poster for " + (post.name || "Birthday Star"));
      preview.addEventListener("click", () => openPosterPreview(index, preview));
      actionCell.appendChild(preview);
      row.appendChild(actionCell);
      tbody.appendChild(row);
    });

    table.append(thead, tbody);
    wrapper.appendChild(table);
    postsRoot.appendChild(wrapper);
  }

  function isHomeScreenApp() {
    return window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true;
  }

  function loadOriginalPhoto(post) {
    if (!post.photo) {
      return Promise.reject(new Error("The original birthday photograph is missing from this record. No substitute image will be used."));
    }
    if (post.__photoPromise) return post.__photoPromise;

    post.__photoPromise = new Promise((resolve, reject) => {
      const image = new Image();
      image.crossOrigin = "anonymous";
      image.decoding = "async";
      image.onload = () => {
        if (image.naturalWidth > 0 && image.naturalHeight > 0) {
          resolve(image);
        } else {
          reject(new Error("The original birthday photograph could not be decoded. Please check the uploaded photo."));
        }
      };
      image.onerror = () => reject(new Error("The original birthday photograph could not be loaded. Please check that the uploaded photo is available."));
      image.src = new URL(post.photo, document.baseURI).toString();

      if (image.complete) {
        if (image.naturalWidth > 0) resolve(image);
        else if (image.naturalWidth === 0) {
          reject(new Error("The original birthday photograph could not be loaded. No incorrect placeholder poster was created."));
        }
      }
    }).catch((error) => {
      post.__photoPromise = null;
      throw error;
    });

    return post.__photoPromise;
  }

  function canvasToPng(canvas) {
    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (!blob || blob.size === 0 || blob.type !== "image/png") {
          reject(new Error("The poster could not be exported as a PNG image."));
          return;
        }
        resolve(blob);
      }, "image/png");
    });
  }

  async function fetchApprovedPoster(post) {
    const posterUrl = new URL(post.poster_file_url, document.baseURI);
    if (posterUrl.origin !== window.location.origin) {
      throw new Error("The approved poster file is not hosted on this website.");
    }

    const response = await fetch(posterUrl.toString(), { cache: "no-store" });
    if (!response.ok) {
      throw new Error("The approved poster could not be loaded (HTTP " + response.status + ").");
    }
    const contentType = (response.headers.get("content-type") || "").toLowerCase();
    if (!contentType.includes("image/png")) {
      throw new Error("The approved poster link did not return a PNG image.");
    }

    const blob = await response.blob();
    if (!blob.size) throw new Error("The approved poster file is empty.");
    return blob;
  }

  async function getCanonicalPosterBlob(post) {
    // One record gets one canonical PNG per page session. Preview and every
    // subsequent download use this exact Blob; the renderer is never rerun.
    if (post.__posterBlob) return post.__posterBlob;
    if (post.__posterPromise) return post.__posterPromise;

    post.__posterPromise = (async () => {
      let blob;

      if (post.poster_file_url) {
        blob = await fetchApprovedPoster(post);
      } else {
        if (!window.BirthdayPosterRenderer ||
            typeof window.BirthdayPosterRenderer.render !== "function") {
          throw new Error("The poster renderer did not load. Please refresh the page and try again.");
        }

        const photo = await loadOriginalPhoto(post);
        const canvas = await window.BirthdayPosterRenderer.render(post, photo);
        blob = await canvasToPng(canvas);
      }

      if (!blob || blob.size === 0 || blob.type !== "image/png") {
        throw new Error("The final poster is not a valid PNG image. It has not been saved.");
      }

      post.__posterBlob = blob;
      return blob;
    })().catch((error) => {
      post.__posterPromise = null;
      throw error;
    });

    return post.__posterPromise;
  }

  function safeFilename(name) {
    return String(name || "birthday")
      .replace(/[^a-z0-9-_ ]/gi, "")
      .trim()
      .replace(/\s+/g, "-") || "birthday";
  }

  function closePosterPreview(overlay, objectUrl) {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    if (activePreviewUrl === objectUrl) activePreviewUrl = null;
    if (overlay && overlay.isConnected) overlay.remove();
  }

  function showPosterPreview(blob, filename) {
    const old = document.getElementById("birthday-save-preview");
    if (old) closePosterPreview(old, activePreviewUrl);

    const objectUrl = URL.createObjectURL(blob);
    activePreviewUrl = objectUrl;

    const overlay = document.createElement("div");
    overlay.id = "birthday-save-preview";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "Exact birthday poster preview");
    overlay.style.cssText = "position:fixed;inset:0;z-index:99999;background:rgba(28,18,38,.96);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:18px;overflow:auto;";

    const topBar = document.createElement("div");
    topBar.style.cssText = "width:min(100%,560px);display:flex;justify-content:flex-end;margin-bottom:10px;";
    const close = document.createElement("button");
    close.type = "button";
    close.textContent = "Close";
    close.style.cssText = "border:0;border-radius:22px;background:#fff;color:#39244f;font-weight:700;padding:11px 18px;font-size:15px;";
    close.addEventListener("click", () => closePosterPreview(overlay, objectUrl));
    topBar.appendChild(close);

    const instruction = document.createElement("p");
    instruction.textContent = isHomeScreenApp()
      ? "This is your final poster. Press and hold the image to save it to Photos, or use Save PNG."
      : "This is your final poster. Save PNG downloads this exact image without generating it again.";
    instruction.style.cssText = "max-width:560px;color:#fff;text-align:center;font:600 15px/1.5 Arial,sans-serif;margin:0 0 14px;";

    const image = document.createElement("img");
    image.src = objectUrl;
    image.alt = filename;
    image.draggable = false;
    image.style.cssText = "display:block;max-width:min(100%,520px);max-height:68vh;object-fit:contain;border-radius:10px;background:#fff;box-shadow:0 12px 34px rgba(0,0,0,.35);";

    const save = document.createElement("a");
    save.href = objectUrl;
    save.download = filename;
    save.textContent = "Save PNG";
    save.style.cssText = "display:inline-flex;align-items:center;justify-content:center;margin-top:16px;border:0;border-radius:26px;background:#e94d91;color:#fff;text-decoration:none;font:800 15px Arial,sans-serif;padding:14px 26px;box-shadow:0 4px 0 rgba(0,0,0,.18);";

    const note = document.createElement("p");
    note.textContent = "The preview above and the saved PNG are the same image file.";
    note.style.cssText = "max-width:560px;color:#eadff2;text-align:center;font:12px/1.5 Arial,sans-serif;margin:12px 0 0;";

    overlay.append(topBar, instruction, image, save, note);
    overlay.addEventListener("click", (event) => {
      if (event.target === overlay) closePosterPreview(overlay, objectUrl);
    });
    document.addEventListener("keydown", function onEscape(event) {
      if (event.key === "Escape" && overlay.isConnected) {
        document.removeEventListener("keydown", onEscape);
        closePosterPreview(overlay, objectUrl);
      }
    });
    document.body.appendChild(overlay);
    close.focus();
  }

  async function openPosterPreview(index, trigger) {
    const post = currentPosts[index];
    if (!post) return;

    const originalLabel = trigger ? trigger.textContent : "";
    if (trigger) {
      trigger.disabled = true;
      trigger.textContent = "Preparing poster…";
    }

    try {
      const blob = await getCanonicalPosterBlob(post);
      const filename = safeFilename(post.name) + "-birthday-wish.png";
      showPosterPreview(blob, filename);
    } catch (error) {
      console.error("Birthday poster preview failed:", error);
      alert("The birthday poster could not be prepared. " +
        (error && error.message ? error.message : "Please try again."));
    } finally {
      if (trigger) {
        trigger.disabled = false;
        trigger.textContent = originalLabel || "Preview & Save";
      }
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
