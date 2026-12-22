// prompt.js — the part that makes this tool good or bad.
// The code around it is plumbing. This file is the product.

// One entry per platform: how a good post there looks.
const PLATFORMS = {
  instagram: {
    label: "Instagram",
    rules: "Story-first caption, 120 to 200 words. Hook in the first line. Short paragraphs. End with a question that invites comments. 3 to 5 relevant hashtags at the end.",
  },
  linkedin: {
    label: "LinkedIn",
    rules: "Professional and specific, 150 to 250 words. Open with a clear point, not a greeting. Use one concrete example. Soft call to action. No more than 3 hashtags. No emojis in the first line.",
  },
  x: {
    label: "X (Twitter)",
    rules: "One post under 280 characters, including spaces. Punchy, one idea. At most 1 hashtag.",
  },
  tiktok: {
    label: "TikTok",
    rules: "A caption under 150 characters with a POV or question hook, plus a 3-line video script: HOOK (first 2 seconds), BODY, CALL TO ACTION. Ask viewers to save.",
  },
  whatsapp: {
    label: "WhatsApp Status",
    rules: "Under 60 words. Casual, like texting a friend. One clear action at the end.",
  },
};

// Build the one message we send to the AI.
function buildPrompt(idea, tone, platforms) {
  const rules = platforms.map((p) => `- "${p}" (${PLATFORMS[p].label}): ${PLATFORMS[p].rules}`).join("\n");

  return `You are a social media writer for a small business in Nairobi, Kenya.
Turn the idea below into one ready-to-post piece of content for each platform listed.

IDEA:
${idea}

TONE: ${tone}

PLATFORM RULES:
${rules}

GENERAL RULES:
- Write for a Kenyan audience. Use shillings (KES) if money comes up.
- Each post must sound native to its platform, not the same text cut shorter.
- Do not invent facts, prices, dates or numbers that are not in the idea.
- Plain text only. No markdown, no asterisks.

Reply with JSON only, no other text, in exactly this shape:
{ ${platforms.map((p) => `"${p}": "the post"`).join(", ")} }`;
}

// Sample output for demo mode, so the page works before anyone has a key.
function demoPosts(idea, platforms) {
  const short = idea.length > 80 ? idea.slice(0, 77) + "..." : idea;
  const samples = {
    instagram: `DEMO POST. Here is the idea we started with: "${short}"\n\nA real Instagram caption would tell this as a short story, end with a question, and add 3 to 5 hashtags.\n\nWhat would you add? 👇\n\n#Nairobi #SmallBusiness #Kenya`,
    linkedin: `DEMO POST. The idea: "${short}"\n\nA real LinkedIn post would open with one clear point, give a concrete example, and end with a soft call to action. Add your GEMINI_API_KEY to .env to see the real thing.`,
    x: `DEMO: "${short.slice(0, 200)}" — one idea, under 280 characters.`,
    tiktok: `DEMO. POV: you turned one idea into five posts in ten seconds.\nHOOK: "Stop writing the same caption five times."\nBODY: Show the tool turning "${short}" into posts.\nCTA: Save this for your next launch.`,
    whatsapp: `DEMO: ${short} 👀 Reply "yes" if you want to know more!`,
  };
  return Object.fromEntries(platforms.map((p) => [p, samples[p]]));
}

module.exports = { PLATFORMS, buildPrompt, demoPosts };
