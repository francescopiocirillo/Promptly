// Browser adapter for the shared library and Quick Copy UI.
window.promptlyWeb = (() => {
  const name = "promptly.library.v1";
  const localShortcut = () =>
    keys.includes(localStorage.promptlyShortcut)
      ? localStorage.promptlyShortcut
      : keys[0];
  addEventListener("storage", (event) => {
    if (event.key === "promptlyShortcut" && ready && !isPicker) {
      sys.key = localShortcut();
      render();
    }
  });
  const channel =
    typeof BroadcastChannel === "function" ? new BroadcastChannel(name) : null;
  let installEvent,
    offline = false,
    updateWaiting = false,
    ready = false;
  const isPicker = location.pathname.endsWith("/quick.html");
  const embedded = window.parent !== window;
  const popup = new URLSearchParams(location.search).has("popup");
  const connection = new Promise((resolve, reject) => {
    const req = indexedDB.open(name, 1);
    req.onupgradeneeded = () => req.result.createObjectStore("library");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () =>
      reject(
        new Error("Local storage is unavailable. Allow site data and reload."),
      );
  });
  // Each edit reads the newest record inside the same transaction that writes it.
  async function change(edit) {
    const store = await connection;
    return new Promise((resolve, reject) => {
      const tx = store.transaction("library", "readwrite");
      const table = tx.objectStore("library");
      const request = table.get("data");
      let data,
        changed = false;
      request.onsuccess = () => {
        try {
          data = request.result || initial();
          if (edit) edit(data);
          if (edit || !request.result) {
            if (new Blob([JSON.stringify(data)]).size > 32 * 1024 * 1024)
              throw "Library too large (32 MB maximum).";
            table.put(data, "data");
            changed = true;
          }
        } catch (e) {
          tx.abort();
          reject(e);
        }
      };
      tx.oncomplete = () => {
        if (changed) channel?.postMessage("refresh");
        resolve(data);
      };
      tx.onabort = () =>
        reject(
          new Error(
            "Could not save your library. Check available browser storage.",
          ),
        );
    });
  }
  async function refresh() {
    if (!ready) return;
    const latest = await change();
    db = latest;
    if (isPicker) update();
    else render();
  }
  if (channel) channel.onmessage = refresh;
  addEventListener("focus", () => {
    if (!channel) refresh();
  });
  addEventListener("pageshow", (e) => {
    if (e.persisted) refresh();
  });
  function dismiss(copied = false) {
    if (embedded) {
      parent.postMessage({ type: "promptly-close", copied }, location.origin);
      return;
    }
    if (popup) {
      window.close();
      if (!copied) return;
    }
    if (!copied) {
      location.replace("./");
      return;
    }
    $("#hint").textContent = "Copied to clipboard";
    busy = false;
    input.select();
  }
  function showPicker() {
    if (modal.open) return;
    modal.classList.add("picker");
    modal.innerHTML = '<iframe title="Quick Copy" src="./quick.html"></iframe>';
    modal.showModal();
    modal.addEventListener(
      "close",
      () => {
        modal.classList.remove("picker");
        modal.replaceChildren();
      },
      { once: true },
    );
  }
  addEventListener("message", (e) => {
    if (
      isPicker ||
      e.origin !== location.origin ||
      e.data?.type !== "promptly-close" ||
      e.source !== document.querySelector("dialog.picker iframe")?.contentWindow
    )
      return;
    modal.close();
    if (e.data.copied) {
      toast("Prompt copied");
      refresh();
    }
  });
  async function backup(save) {
    if (save) {
      const library = await change();
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(library, null, 2)], {
          type: "application/json",
        }),
      );
      const a = document.createElement("a");
      a.download =
        "Promptly-" + new Date().toISOString().slice(0, 10) + ".json";
      a.href = url;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      return true;
    }
    return new Promise((resolve, reject) => {
      const f = document.createElement("input");
      f.type = "file";
      f.accept = ".json,application/json";
      f.oncancel = () => resolve(null);
      f.onchange = () => {
        const file = f.files[0];
        if (!file) return resolve(null);
        if (file.size > 48 * 1024 * 1024) return reject("File too large.");
        file.text().then(resolve, reject);
      };
      f.click();
    });
  }
  function merge(d, incoming) {
    const map = new Map(),
      existing = new Set(d.items.map((p) => norm(p.key)));
    const ids = new Set([...d.cats, ...d.items].map((x) => x.id));
    const unique = (id) => {
      if (ids.has(id)) id = uid();
      ids.add(id);
      return id;
    };
    for (const c of incoming.cats) {
      let cat = d.cats.find((v) => norm(v.name) === norm(c.name));
      if (!cat) {
        cat = { ...c, id: unique(c.id) };
        d.cats.push(cat);
      }
      map.set(c.id, cat.id);
    }
    let count = 0;
    for (const p of incoming.items) {
      if (existing.has(norm(p.key))) continue;
      d.items.push({ ...p, id: unique(p.id), cat: map.get(p.cat) || "" });
      count++;
    }
    return count;
  }
  function restore(data) {
    const existing = new Set(db.items.map((p) => norm(p.key)));
    const overlap = data.items.filter((p) => existing.has(norm(p.key))).length;
    dialog(
      "Import library",
      `<p>This file contains ${data.items.length} prompts and ${data.cats.length} categories.</p>
    <label class="inline"><input name="mode" type="radio" value="merge" checked> Merge and keep my prompts</label>
    <p>Skip ${overlap} matching keywords. Categories with the same name are combined.</p>
    <label class="inline"><input name="mode" type="radio" value="replace"> Replace my entire library</label>
    <p>Replace removes all current prompts and categories. Export a backup first.</p>`,
      "Import",
      async (f) => {
        let added;
        if (
          f.get("mode") === "replace" &&
          !confirm(
            "Permanently replace this browser’s library with the backup?",
          )
        )
          throw "Import cancelled.";
        await commit((d) => {
          if (f.get("mode") === "merge") added = merge(d, data);
          else {
            d.items = data.items;
            d.cats = data.cats;
            added = data.items.length;
          }
        });
        go("all");
        toast(`Imported ${added} ${added === 1 ? "prompt" : "prompts"}`);
      },
    );
  }
  async function invoke(cmd, args = {}) {
    switch (cmd) {
      case "read_data":
        return change();
      case "status":
        return { key: localShortcut() };
      case "backup":
        return backup(args.export);
      case "open_quick":
        return showPicker();
      case "dismiss":
        return dismiss();
      case "put":
        try {
          await navigator.clipboard.writeText(args.text);
        } catch {
          const field = document.createElement("textarea");
          field.value = args.text;
          field.readOnly = true;
          field.style.position = "fixed";
          field.style.left = "-9999px";
          document.body.append(field);
          field.select();
          let ok = false;
          try {
            ok = document.execCommand("copy");
          } finally {
            field.remove();
          }
          if (!ok) throw "Copy blocked. Allow clipboard access for this site.";
        }
        if (args.quick) {
          await change((d) => {
            const p = d.items.find((v) => v.id === args.id);
            if (p) {
              p.hits++;
              p.used = Date.now();
            }
          });
          dismiss(true);
        }
        return;
      default:
        throw "Unavailable in this browser.";
    }
  }
  function status() {
    const node = document.querySelector("#offline");
    if (node)
      node.textContent = updateWaiting
        ? "Close all Promptly tabs to update"
        : offline
          ? "Ready offline"
          : "Offline cache unavailable";
  }
  addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    installEvent = e;
  });
  addEventListener("appinstalled", () => {
    installEvent = null;
    document.querySelector("#install")?.remove();
  });
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker
      .register("./sw.js")
      .then(async (reg) => {
        function check() {
          if (reg.waiting && navigator.serviceWorker.controller) {
            updateWaiting = true;
            status();
          }
        }
        reg.addEventListener("updatefound", () =>
          reg.installing?.addEventListener("statechange", check),
        );
        await navigator.serviceWorker.ready;
        offline = true;
        check();
        status();
      })
      .catch(() => status());
  }
  function settings() {
    const standalone =
      matchMedia("(display-mode: standalone)").matches || navigator.standalone;
    dialog(
      "Settings",
      `<div><strong>Browser library</strong><p>${db.items.length} prompts on this device. Clearing site data removes them. Export a JSON backup to move between desktop, browsers and devices.</p>
      <div class="row"><button type="button" class="secondary" data-act="export">${icon("download")} Export</button><button type="button" class="secondary" data-act="import">${icon("upload")} Import</button></div></div>
      <div class="block"><strong>Promptly Web</strong><p id="offline"></p>
      ${standalone ? "" : '<button class="secondary" type="button" id="install">Install app</button><p hidden id="instructions">In Chrome or Edge, open the browser menu and choose Install. On iPhone or iPad, use Share → Add to Home Screen in Safari. On Mac, use Safari → File → Add to Dock.</p>'}</div>
      <div class="block"><label>Quick Copy shortcut in this app<select id="webkey">${keys.map((k) => `<option value="${k}" ${k === sys.key ? "selected" : ""}>${keyLabel(k)}</option>`).join("")}</select></label><p>Press Enter to copy, then ${mod}V to paste. The browser or operating system may reserve a shortcut.</p>
      <details><summary>Global shortcut for Chrome and Edge</summary><p>On desktop, unzip the launcher and choose Load unpacked in developer mode at <code>${navigator.userAgent.includes("Edg/") ? "edge" : "chrome"}://extensions</code>. Use the same browser profile. Open extension shortcuts to check or change ${mod}Shift+9. Keep the browser running.</p>
      <a href="./Promptly-Quick-Copy.zip" download>Download the extension (.zip)</a></details></div>`,
    );
    status();
    $("#webkey").onchange = (e) => {
      localStorage.promptlyShortcut = sys.key = e.target.value;
      render();
    };
    const install = $("#install");
    if (install)
      install.onclick = async () => {
        if (!installEvent) {
          $("#instructions").hidden = false;
          return;
        }
        const event = installEvent;
        installEvent = null;
        await event.prompt();
      };
  }
  function mount() {
    ready = true;
    const aside = $("aside");
    const top = document.createElement("header");
    top.className = "mobile-header";
    top.innerHTML = `<button id="drawer" aria-label="Open navigation" aria-expanded="false">${icon("list")}</button><span class="logo">${icon("layers")}</span>Promptly<button aria-label="Quick Copy" data-act="quick">${icon("keyboard")}</button><button aria-label="Settings" data-act="settings">${icon("settings")}</button>`;
    $("main").prepend(top);
    const shade = document.createElement("div");
    shade.id = "shade";
    document.body.append(shade);
    const drawer = (open) => {
      document.body.classList.toggle("drawer-open", open);
      $("#drawer").setAttribute("aria-expanded", open);
      $("main").inert = open;
      if (open) aside.querySelector("button")?.focus();
    };
    $("#drawer").onclick = () => drawer(true);
    shade.onclick = () => drawer(false);
    aside.addEventListener("click", (e) => {
      if (e.target.closest("button")) drawer(false);
    });
    addEventListener("keydown", (e) => {
      if (e.key === "Escape") drawer(false);
    });
    matchMedia("(max-width: 800px)").addEventListener("change", () =>
      drawer(false),
    );
    $(".bar .primary").setAttribute("aria-label", "New prompt");
    $("#search").placeholder =
      innerWidth < 580 ? "Search prompts" : "Search by title, keyword or tag";
    $("#search").setAttribute("aria-label", "Search prompts");
    if (new URLSearchParams(location.search).has("new")) {
      history.replaceState(null, "", location.pathname);
      edit();
    }
  }
  addEventListener("DOMContentLoaded", () => {
    if (!isPicker) return;
    ready = true;
    if (!embedded) {
      const back = document.createElement("a");
      back.href = "./";
      back.textContent = "Library";
      back.className = "back";
      document.querySelector("footer").prepend(back);
    }
    const escKey = document.querySelector("kbd");
    if (matchMedia("(pointer: coarse)").matches) escKey.textContent = "Close";
    escKey.onclick = () => dismiss();
  });
  return {
    core: { invoke },
    event: { listen: async () => {} },
    mount,
    settings,
    change,
    restore,
  };
})();
