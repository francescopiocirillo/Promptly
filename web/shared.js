const $ = (s) => document.querySelector(s);
const {
  core: { invoke },
  event: { listen },
} = window.promptlyWeb || window.__TAURI__;
const mac = navigator.platform.includes("Mac");
document.documentElement.classList.toggle("windows", !mac);
const mod = mac ? "⌘" : "Ctrl+";
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const icon = (name) => icons[name] || icons["file-text"];
document
  .querySelectorAll("[data-icon]")
  .forEach((e) => (e.innerHTML = icon(e.dataset.icon)));
const uid = () => crypto.randomUUID();
const norm = (v) =>
  v
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
const palette = ["violet", "mint", "orange", "blue", "pink", "gold"];
const glyphs = [
  "pen-line",
  "square-terminal",
  "megaphone",
  "mail",
  "image",
  "languages",
  "text-quote",
  "camera",
  "messages-square",
  "wand-sparkles",
  "file-text",
  "book-open",
];
const keys = [
  "CommandOrControl+Shift+Space",
  "CommandOrControl+Shift+P",
  "CommandOrControl+Alt+P",
  "CommandOrControl+Shift+J",
  "Alt+Shift+Space",
];
const keyLabel = (k) =>
  k
    ? mac
      ? k
          .replace("CommandOrControl", "⌘")
          .replace("Shift", "⇧")
          .replace("Alt", "⌥")
          .replaceAll("+", "")
          .replace("Space", " Space")
      : k.replace("CommandOrControl", "Ctrl").replace("Space", "Space")
    : "Set up";
function initial() {
  const cats = ["Writing", "Development", "Marketing", "Work", "Images"].map(
    (name, i) => ({ name, id: uid(), color: palette[i] }),
  );
  const samples = [
    [
      "Rewrite for clarity",
      "rewrite",
      0,
      0,
      "editing, style",
      "Rewrite the text below using short sentences and precise language. Keep the meaning, tone, names and numbers intact. Return only the revised text.\n\nText:\n",
    ],
    [
      "Code review",
      "review",
      1,
      1,
      "code, debugging",
      "Review the code below. Start with bugs that could produce incorrect results. For each one, show a failing test case and suggest the smallest fix.\n\n",
    ],
    [
      "Short video ideas",
      "reel",
      2,
      2,
      "social, ideas",
      "Suggest five ideas for a 30-second Reel on the topic below. Give each one an opening line, three shots and a closing question for the audience.\n\nTopic: ",
    ],
    [
      "Follow-up email",
      "email",
      3,
      3,
      "email, clients",
      "Write a short follow-up email from these notes. Open with what we agreed on and close with a concrete request. Keep the subject line under six words.\n\n",
    ],
    [
      "Translate into English",
      "eng",
      0,
      5,
      "english",
      "Translate the following text into natural, professional English. Preserve the formatting and proper names. Return only the translation.\n\n",
    ],
    [
      "Product photography",
      "photo",
      4,
      7,
      "design, photography",
      "Create an editorial photograph of the product described below. Use soft side lighting, a matte background and realistic contact shadows. Leave the top third clear for a headline.\n\n",
    ],
    [
      "Meeting notes",
      "notes",
      3,
      6,
      "meetings",
      "Summarize this transcript under three headings. List decisions, open questions and action items with owners and due dates. Flag missing information.\n\n",
    ],
    [
      "Explain an error",
      "debug",
      1,
      1,
      "debugging",
      "Explain this error message in plain English. Identify the most likely cause, how to verify it and the first change to try.\n\n",
    ],
    [
      "Content calendar",
      "plan",
      2,
      8,
      "social",
      "Plan seven days of content for the audience described below. Include a format, title, goal and one metric for each post.\n\n",
    ],
  ];
  return {
    version: 1,
    key: keys[0],
    cats,
    items: samples.map(([title, key, c, g, t, text], i) => ({
      id: uid(),
      title,
      key,
      cat: cats[c].id,
      glyph: glyphs[g],
      tags: t.split(", "),
      text,
      star: i === 0 || i === 2,
      updated: Date.now() - i * 1000,
      hits: 0,
      used: 0,
    })),
  };
}
function badge(p, data) {
  const c = data.cats.find((c) => c.id === p.cat);
  return (
    '<span class="badge ' +
    (c?.color || "grey") +
    '">' +
    icon(p.glyph) +
    "</span>"
  );
}
function ranked(data, q, sort = "used") {
  q = norm(q).replace(/^\//, "");
  const score = (p) => {
    if (!q) return 0;
    const k = norm(p.key),
      t = norm(p.title);
    if (k === q) return 5;
    if (k.startsWith(q)) return 4;
    if (t.startsWith(q)) return 3;
    const meta = [
      k,
      t,
      ...p.tags.map(norm),
      norm(data.cats.find((c) => c.id === p.cat)?.name || ""),
    ].join(" ");
    if (meta.includes(q)) return 2;
    const all = meta + " " + norm(p.text);
    return q.split(/\s+/).every((w) => all.includes(w)) ? 1 : -1;
  };
  return data.items
    .map((p) => [p, score(p)])
    .filter((x) => x[1] >= 0)
    .sort(
      ([a, x], [b, y]) =>
        y - x ||
        (sort === "name"
          ? a.title.localeCompare(b.title, "en")
          : b[sort] - a[sort]) ||
        b.updated - a.updated,
    )
    .map((x) => x[0]);
}
