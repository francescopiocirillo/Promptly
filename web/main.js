let db,
  page = "all",
  tag = "",
  view =
    (window.promptlyWeb ? localStorage.promptlyView : localStorage.view) ||
    "grid",
  timer,
  sys,
  serial = Promise.resolve();
const modal = $("dialog"),
  search = $("#search"),
  cards = $("#cards");
$("#find").textContent = mod + "K";
const labels = { all: "All prompts", star: "Favorites", recent: "Recent" };
const tool = (act, g, title) =>
  `<button type="button" data-act="${act}" aria-label="${title}" title="${title}">${icon(g)}</button>`;
const catOf = (id) => db.cats.find((c) => c.id === id);
const item = (id) => db.items.find((p) => p.id === id);
function toast(msg) {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(timer);
  timer = setTimeout(() => el.classList.remove("show"), 2800);
}
function failure(e) {
  const msg = String(e);
  if (modal.open) $("#error").textContent = msg;
  else toast(msg);
}
window.addEventListener("unhandledrejection", (e) => failure(e.reason));
function commit(fn) {
  const task = serial.then(async () => {
    if (window.promptlyWeb) {
      db = await window.promptlyWeb.change(fn);
      render();
      return;
    }
    const next = structuredClone(db);
    fn(next);
    await invoke("save_data", { data: next });
    db = next;
    render();
  });
  serial = task.catch(() => {});
  return task;
}
function go(where) {
  page = where;
  tag = "";
  search.value = "";
  $("#sort").value = page === "recent" ? "used" : "updated";
  render();
  cards.scrollTop = 0;
}
function render() {
  const nav = (id, name, g, count) =>
    `<button data-act="page" data-id="${id}" class="${page === id ? "active" : ""}">${g}<span>${esc(name)}</span><small>${count}</small></button>`;
  const tags = [...new Set(db.items.flatMap((p) => p.tags))].sort();
  if (!tags.includes(tag)) tag = "";
  if (!labels[page] && !catOf(page)) page = "all";
  $("#nav").innerHTML =
    nav("all", labels.all, icon("grid-2x2"), db.items.length) +
    nav(
      "star",
      labels.star,
      icon("star"),
      db.items.filter((p) => p.star).length,
    ) +
    nav(
      "recent",
      labels.recent,
      icon("clock-3"),
      db.items.filter((p) => p.used).length,
    ) +
    `<h4>Categories ${tool("category", "plus", "New category")}</h4>` +
    db.cats
      .map((c) =>
        nav(
          c.id,
          c.name,
          `<i class="${c.color}">${icon("folder")}</i>`,
          db.items.filter((p) => p.cat === c.id).length,
        ),
      )
      .join("") +
    (tags.length
      ? `<h4>Tags</h4><div class="tags">` +
        tags
          .map(
            (t) =>
              `<button data-act="tag" data-id="${esc(t)}" class="${tag === t ? "active" : ""}">${esc(t)}</button>`,
          )
          .join("") +
        "</div>"
      : "");
  $("#heading").textContent = catOf(page)?.name || labels[page];
  $("#rename").hidden = !catOf(page);
  $("#keys").textContent = keyLabel(sys.key);
  $("#view")
    .querySelectorAll("button")
    .forEach((b) => b.classList.toggle("selected", b.dataset.act === view));
  $("#filter").innerHTML = tag
    ? `<button data-act="tag" data-id="">#${esc(tag)} ${icon("x")}</button>`
    : "";
  draw();
}
function draw() {
  const list = ranked(db, search.value, $("#sort").value).filter(
    (p) =>
      (page === "all" ||
        (page === "recent" && p.used) ||
        (page === "star" && p.star) ||
        p.cat === page) &&
      (!tag || p.tags.includes(tag)),
  );
  $("#count").textContent = list.length;
  cards.className = view;
  cards.innerHTML =
    list
      .map(
        (p) => `<article data-act="edit" data-id="${p.id}">
 <div class="meta">${badge(p, db)}<span>${esc(catOf(p.cat)?.name || "Uncategorized")}</span>
 <div class="${p.star ? "fav" : ""}">${tool("star", "star", p.star ? "Remove from favorites" : "Add to favorites")}</div>${tool("more", "ellipsis", "More actions")}</div>
 <div class="content"><button class="title" title="${esc(p.title)}">${esc(p.title)}</button><p>${esc(p.text.slice(0, 320))}</p></div>
 <div class="bottom"><code>/${esc(p.key)}</code><button data-act="copy" title="Copy prompt">${icon("copy")}<span>Copy</span></button></div>
 </article>`,
      )
      .join("") ||
    `<div class="empty">${icon("layers")}<h3>${page === "recent" ? "No recent prompts" : "No prompts found"}</h3><p>${page === "recent" ? "Prompts you copy will appear here." : "Try a different filter or add a new prompt."}</p><button class="primary" data-act="${search.value || tag ? "reset" : "new"}">${search.value || tag ? "Clear filters" : "New prompt"}</button></div>`;
}
function dialog(title, content, submit, handler) {
  modal.innerHTML = `<form><header><h2>${title}</h2>${tool("close", "x", "Close")}</header>
 ${content}<div id="error" role="alert"></div>${submit ? `<footer><button type="button" data-act="close">Cancel</button><button type="submit" class="primary">${submit}</button></footer>` : ""}</form>`;
  $("form").onsubmit = async (e) => {
    e.preventDefault();
    if (!handler) return;
    const btn = e.target.querySelector("[type=submit]");
    btn.disabled = true;
    try {
      await handler(new FormData(e.target));
      modal.close();
    } catch (err) {
      failure(err);
    } finally {
      btn.disabled = false;
    }
  };
  if (!modal.open) modal.showModal();
  modal.querySelector("input,textarea,select")?.focus();
}
function edit(p, duplicate = false) {
  const cat = p?.cat ?? catOf(page)?.id;
  dialog(
    !p ? "New prompt" : duplicate ? "Duplicate prompt" : "Edit prompt",
    `
 <label>Title<input name="title" required maxlength="120" placeholder="e.g. Summarize an article" value="${esc(p?.title)}"></label>
 <div class="pair"><label>Keyword<div class="prefix"><b>/</b><input name="key" required maxlength="48" autocomplete="off" placeholder="summarize" value="${duplicate ? "" : esc(p?.key)}"></div></label>
 <label>Category<select name="cat"><option value="">Uncategorized</option>${db.cats.map((c) => `<option value="${c.id}" ${cat === c.id ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select></label></div>
 <label>Prompt text<textarea name="text" required maxlength="150000" placeholder="Write or paste your prompt here…"></textarea></label>
 <label>Tags separated by commas<input name="tags" maxlength="400" value="${esc(p ? p.tags.join(", ") : tag)}" placeholder="work, summary"></label>
 <label>Icon</label><div class="choices">${glyphs.map((g) => `<label><input type="radio" name="glyph" value="${g}" ${(p?.glyph || glyphs[0]) === g ? "checked" : ""}><i>${icon(g)}</i></label>`).join("")}</div>`,
    "Save prompt",
    async (f) => {
      const v = Object.fromEntries(f);
      v.title = v.title.trim();
      v.key = v.key.trim().replace(/^\//, "").toLowerCase();
      if (!v.title || !v.text.trim()) throw "Enter a title and prompt text.";
      if (!validKey(v.key))
        throw "Use letters, numbers, periods, hyphens or underscores without spaces.";
      const id = duplicate || !p ? uid() : p.id;
      if (db.items.some((x) => x.id !== id && norm(x.key) === norm(v.key)))
        throw "This keyword is already in use.";
      v.tags = [
        ...new Set(
          v.tags
            .split(",")
            .map((t) => t.trim().replace(/^#/, "").toLowerCase())
            .filter(Boolean),
        ),
      ];
      await commit((d) => {
        const old = d.items.find((x) => x.id === id);
        if (p && !duplicate && (!old || old.updated !== p.updated))
          throw "This prompt changed elsewhere. Reopen it before saving.";
        if (d.items.some((x) => x.id !== id && norm(x.key) === norm(v.key)))
          throw "This keyword is already in use.";
        if (v.cat && !d.cats.some((c) => c.id === v.cat))
          throw "This category was removed. Select another one.";
        const next = {
          star: false,
          hits: 0,
          used: 0,
          ...old,
          ...v,
          id,
          updated: Date.now(),
        };
        if (old) Object.assign(old, next);
        else d.items.unshift(next);
      });
      if (!p || duplicate) go(v.cat === page ? page : "all");
      toast("Prompt saved");
    },
  );
  $("textarea").value = p?.text || "";
  if (duplicate) $("[name=key]").focus();
}
function category(c) {
  dialog(
    c ? "Edit category" : "New category",
    `<label>Name<input name="name" required maxlength="50" value="${esc(c?.name)}"></label><label>Color</label>
 <div class="choices">${palette.map((k) => `<label class="${k}"><input type="radio" name="color" value="${k}" ${(c?.color || palette[0]) === k ? "checked" : ""}><i>${icon("folder")}</i></label>`).join("")}</div>
 ${c ? '<button type="button" class="danger" data-act="removeCat">Delete category</button>' : ""}`,
    "Save",
    async (f) => {
      const name = f.get("name").trim();
      if (
        !name ||
        db.cats.some((x) => x.id !== c?.id && norm(x.name) === norm(name))
      )
        throw "Choose a unique name.";
      const next = { id: c?.id || uid(), name, color: f.get("color") };
      await commit((d) => {
        if (c)
          Object.assign(
            d.cats.find((x) => x.id === c.id),
            next,
          );
        else d.cats.push(next);
      });
      go(next.id);
    },
  );
}
function more(p, b) {
  const menu = document.createElement("div");
  menu.id = "menu";
  menu.dataset.id = p.id;
  menu.innerHTML =
    `<small>${p.hits} ${p.hits === 1 ? "copy" : "copies"}</small>` +
    [
      ["edit", "pencil", "Edit"],
      ["duplicate", "copy", "Duplicate"],
      ["delete", "trash-2", "Delete"],
    ]
      .map(([a, i, l]) => `<button data-act="${a}">${icon(i)}${l}</button>`)
      .join("");
  document.body.append(menu);
  const r = b.getBoundingClientRect();
  menu.style.left = r.right - 155 + "px";
  menu.style.top =
    Math.min(innerHeight - menu.offsetHeight - 8, r.bottom) + "px";
}
const validKey = (k) => /^[\p{L}\d._-]{1,48}$/u.test(k);
function validate(d) {
  const ids = new Set(),
    words = new Set();
  const check = (id) =>
    typeof id === "string" &&
    /^[a-f0-9-]{36}$/.test(id) &&
    !ids.has(id) &&
    ids.add(id);
  if (
    d?.version !== 1 ||
    !Array.isArray(d.cats) ||
    !Array.isArray(d.items) ||
    !d.cats.every(
      (c) =>
        check(c.id) &&
        typeof c.name === "string" &&
        c.name.trim() &&
        palette.includes(c.color),
    ) ||
    !d.items.every(
      (p) =>
        check(p.id) &&
        typeof p.key === "string" &&
        validKey(p.key) &&
        !words.has(norm(p.key)) &&
        words.add(norm(p.key)) &&
        typeof p.text === "string" &&
        p.text.trim() &&
        typeof p.title === "string" &&
        p.title.trim() &&
        glyphs.includes(p.glyph) &&
        Array.isArray(p.tags) &&
        p.tags.every((t) => typeof t === "string") &&
        [p.hits, p.updated, p.used].every(Number.isFinite) &&
        typeof p.star === "boolean" &&
        (p.cat === "" || d.cats.some((c) => c.id === p.cat)),
    )
  )
    throw "Invalid Promptly backup.";
}
async function settings() {
  if (window.promptlyWeb) return window.promptlyWeb.settings();
  sys = await invoke("status");
  dialog(
    "Settings",
    `<label>Global shortcut<select id="key">${keys.map((k) => `<option value="${k}" ${k === db.key ? "selected" : ""}>${keyLabel(k)}</option>`).join("")}</select></label>
 ${!sys.key ? '<p class="danger">This shortcut is unavailable. Choose another.</p>' : ""}
 <label class="inline"><input type="checkbox" id="auto" ${sys.auto ? "checked" : ""}> Launch in the background at login</label>
 <div class="block"><strong>Quick Copy</strong><p>Press Enter to copy the prompt and close the window. Press ${mod}V to paste it where you want.</p></div>
 <div class="block"><strong>Local library</strong><p>${db.items.length} prompts on this computer. JSON backups are stored as plain text.</p><div class="row"><button type="button" class="secondary" data-act="export">${icon("download")} Export</button><button type="button" class="secondary" data-act="import">${icon("upload")} Import</button></div></div><button type="button" data-act="exit">Quit Promptly</button>`,
    "Save",
    async () => {
      const key = $("#key").value,
        enabled = $("#auto").checked;
      await invoke("shortcut", { key });
      if (sys.auto !== enabled) await invoke("startup", { enabled });
      sys = await invoke("status");
      await commit((d) => {
        d.key = key;
      });
      toast("Settings saved");
    },
  );
}
function used(id) {
  return commit((d) => {
    const p = d.items.find((x) => x.id === id);
    if (p) {
      p.hits++;
      p.used = Date.now();
    }
  });
}
document.onclick = async (e) => {
  const b = e.target.closest("[data-act]"),
    id = b?.closest("[data-id]")?.dataset.id,
    p = item(id);
  $("#menu")?.remove();
  if (!b) return;
  const a = b.dataset.act;
  switch (a) {
    case "page":
      go(id);
      break;
    case "reset":
      go("all");
      break;
    case "tag":
      tag = id === tag ? "" : id;
      render();
      break;
    case "grid":
    case "list":
      localStorage[window.promptlyWeb ? "promptlyView" : "view"] = view = a;
      render();
      break;
    case "new":
      edit();
      break;
    case "edit":
      edit(p);
      break;
    case "duplicate":
      edit(p, true);
      break;
    case "category":
      category();
      break;
    case "rename":
      category(catOf(page));
      break;
    case "removeCat":
      dialog(
        "Delete this category?",
        "<p>Your prompts will move to Uncategorized.</p>",
        "Delete",
        async () => {
          await commit((d) => {
            d.cats = d.cats.filter((c) => c.id !== page);
            d.items.forEach((p) => {
              if (p.cat === page) p.cat = "";
            });
          });
          go("all");
        },
      );
      break;
    case "star":
      await commit((d) => {
        const x = d.items.find((p) => p.id === id);
        x.star = !x.star;
      });
      break;
    case "more":
      more(p, b);
      break;
    case "delete":
      dialog(
        "Delete this prompt?",
        `<p>“${esc(p.title)}” will be permanently deleted.</p>`,
        "Delete",
        () =>
          commit((d) => {
            d.items = d.items.filter((x) => x.id !== id);
          }),
      );
      break;
    case "copy":
      await invoke("put", { text: p.text, id, quick: false });
      toast("Prompt copied");
      await used(id);
      break;
    case "close":
      modal.close();
      break;
    case "quick":
      await invoke("open_quick");
      break;
    case "settings":
      await settings();
      break;
    case "exit":
      await invoke("exit_app");
      break;

    case "export":
      if (await invoke("backup", { export: true })) {
        modal.close();
        toast("Library exported");
      }
      break;
    case "import": {
      const raw = await invoke("backup", { export: false });
      if (!raw) return;
      let data;
      try {
        data = JSON.parse(raw);
        validate(data);
      } catch {
        throw "Invalid file. Choose a Promptly backup.";
      }
      if (window.promptlyWeb) return window.promptlyWeb.restore(data);
      dialog(
        "Restore library?",
        `<p>This will replace your library with ${data.items.length} prompts and ${data.cats.length} categories. Export a backup first to keep your current library.</p>`,
        "Replace",
        async () => {
          await commit((d) => {
            d.items = data.items;
            d.cats = data.cats;
          });
          go("all");
          toast("Library restored");
        },
      );
    }
  }
};
search.oninput = () => {
  draw();
  cards.scrollTop = 0;
};
$("#sort").onchange = draw;
cards.onscroll = () => $("#menu")?.remove();
document.onkeydown = (e) => {
  const combo = [
    (mac ? e.metaKey : e.ctrlKey) && "CommandOrControl",
    e.altKey && "Alt",
    e.shiftKey && "Shift",
    e.code.replace(/^Key/, ""),
  ]
    .filter(Boolean)
    .join("+");
  if (combo === sys?.key && !(window.promptlyWeb && modal.open)) {
    e.preventDefault();
    if (!e.repeat) invoke("open_quick");
    return;
  }
  if (!window.promptlyWeb && mac && e.metaKey && e.key === "q") {
    e.preventDefault();
    invoke("exit_app");
    return;
  }
  if (modal.open) {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter")
      $("form").requestSubmit();
    return;
  }
  if (e.key === "Escape") {
    $("#menu")?.remove();
    search.value = "";
    draw();
  }
  if (e.metaKey || e.ctrlKey) {
    if (["k", "f"].includes(e.key)) {
      e.preventDefault();
      search.select();
      search.focus();
    }
    if (e.key === "n") {
      e.preventDefault();
      edit();
    }
  }
};
async function start() {
  db = await invoke("read_data");
  if (!db) {
    db = initial();
    await invoke("save_data", { data: db });
  }
  sys = await invoke("status");
  await listen("used", ({ payload }) => used(payload));
  render();
  window.promptlyWeb?.mount();
  if (!sys.key) toast("Choose an available shortcut in Settings");
}
start().catch((e) => {
  cards.textContent = "Startup error · " + String(e);
});
