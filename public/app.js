// app.js — the browser side. It never talks to the AI directly:
// it sends the idea to OUR server, and our server talks to the AI.

const form = document.getElementById("form");
const statusEl = document.getElementById("status");
const results = document.getElementById("results");
const button = document.getElementById("go");

// Names to show on each card, and limits worth warning about.
const LABELS = { instagram: "Instagram", linkedin: "LinkedIn", x: "X (Twitter)", tiktok: "TikTok", whatsapp: "WhatsApp Status" };
const LIMITS = { x: 280, instagram: 2200, linkedin: 3000, tiktok: 2200, whatsapp: 700 };

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  // 1. Collect what the user typed and ticked
  const idea = document.getElementById("idea").value;
  const tone = document.getElementById("tone").value;
  const platforms = [...document.querySelectorAll('input[name="platform"]:checked')].map((box) => box.value);

  // 2. Send it to our server
  setStatus("Writing your posts…");
  button.disabled = true;
  try {
    const res = await fetch("/api/repurpose", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idea, tone, platforms }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);

    // 3. Show one card per platform
    showPosts(data.posts, data.demo);
    setStatus("");
  } catch (err) {
    setStatus(err.message || "Something went wrong. Try again.", true);
  } finally {
    button.disabled = false;
  }
});

function showPosts(posts, demo) {
  results.innerHTML = "";
  if (demo) {
    results.insertAdjacentHTML("beforeend", '<p class="demo-note">Demo mode: add your GEMINI_API_KEY to the .env file and restart the server for real posts.</p>');
  }

  for (const [platform, text] of Object.entries(posts)) {
    const card = document.createElement("article");
    card.className = "card";

    const limit = LIMITS[platform];
    const over = limit && text.length > limit;

    card.innerHTML = `
      <div class="card-head">
        <h2></h2>
        <span class="count ${over ? "over" : ""}">${text.length}${limit ? " / " + limit : ""} characters</span>
      </div>
      <p></p>
      <button class="copy" type="button">Copy</button>`;

    // textContent, not innerHTML: the AI's words are shown as text, never run as code
    card.querySelector("h2").textContent = LABELS[platform] || platform;
    card.querySelector("p").textContent = text;

    card.querySelector(".copy").addEventListener("click", async (e) => {
      await navigator.clipboard.writeText(text);
      e.target.textContent = "Copied!";
      setTimeout(() => (e.target.textContent = "Copy"), 1500);
    });

    results.appendChild(card);
  }
}

function setStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.className = isError ? "error" : "";
}
