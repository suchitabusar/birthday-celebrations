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
      photo.src = post.photo || "";
      photo.alt = "Birthday photo of " + (post.name || "Birthday Star");
      photo.loading = "lazy";
      photoWrap.appendChild(photo);

      inner.append(copy, photoWrap);
      article.appendChild(inner);
      postsRoot.appendChild(article);
    });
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
    const gradient = context.createLinearGradient(0, 0, 1080, 1350);
    gradient.addColorStop(0, "#ffe3ef");
    gradient.addColorStop(0.52, "#fff2b7");
    gradient.addColorStop(1, "#e5d9ff");
    context.fillStyle = gradient;
    context.fillRect(0, 0, 1080, 1350);

    context.strokeStyle = "#ffffff";
    context.lineWidth = 18;
    context.beginPath();
    context.roundRect(42, 42, 996, 1266, 52);
    context.stroke();

    const confetti = ["#f04489", "#6543bd", "#f5a900", "#36a9a0"];
    for (let n = 0; n < 65; n += 1) {
      context.save();
      context.translate((n * 157) % 1080, (n * 239) % 1350);
      context.rotate(n * 0.7);
      context.fillStyle = confetti[n % confetti.length];
      context.fillRect(0, 0, 12 + (n % 4) * 4, 24);
      context.restore();
    }

    context.textAlign = "center";
    context.fillStyle = "#6543bd";
    context.font = "bold 42px Arial";
    context.fillText("IT'S PARTY TIME!", 540, 300);
    context.font = "bold 92px Arial";
    context.fillText("HAPPY", 540, 475);
    context.fillText("BIRTHDAY,", 540, 585);

    const name = String(post.name || "Birthday Star");
    let fontSize = 78;
    context.fillStyle = "#f04489";
    context.font = "bold " + fontSize + "px Arial";
    while (context.measureText(name + "!").width > 900 && fontSize > 38) {
      fontSize -= 4;
      context.font = "bold " + fontSize + "px Arial";
    }
    context.fillText(name + "!", 540, 720);

    context.fillStyle = "#8c5b16";
    context.font = "bold 34px Arial";
    context.fillText(displayDate(post.date), 540, 810);

    context.fillStyle = "#634f75";
    context.font = "32px Arial";
    const words = String(post.message || "Have the happiest birthday!").split(" ");
    let line = "";
    let y = 930;
    words.forEach((word) => {
      const next = line ? line + " " + word : word;
      if (context.measureText(next).width > 820 && line) {
        context.fillText(line, 540, y);
        line = word;
        y += 48;
      } else {
        line = next;
      }
    });
    if (line) context.fillText(line, 540, y);

    context.fillStyle = "#6543bd";
    context.font = "bold 28px Arial";
    context.fillText("CAKE  •  CONFETTI  •  GOOD VIBES", 540, 1220);

    const link = document.createElement("a");
    link.download = name + "-birthday-wish.png";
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
