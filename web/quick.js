let db,
  rows = [],
  pos = 0,
  busy = false;
const input = $("#query"),
  out = $("#results");
function update() {
  pos = 0;
  rows = ranked(db, input.value).slice(0, 100);
  out.innerHTML =
    rows
      .map(
        (p, i) =>
          `<button data-index="${i}">${badge(p, db)}<div><strong>${esc(p.title)}</strong><small>${esc(p.text.slice(0, 120))}</small></div><code>/${esc(p.key)}</code></button>`,
      )
      .join("") || '<p class="empty">No prompts found</p>';
  choose();
}
function choose() {
  out.querySelector(".selected")?.classList.remove("selected");
  const b = out.children[pos];
  if (rows[pos]) {
    b.classList.add("selected");
    b.scrollIntoView({ block: "nearest" });
  }
  $("#go").disabled = !rows[pos];
}
async function openPanel() {
  input.value = "";
  input.focus();
  busy = false;
  rows = [];
  db = (await invoke("read_data")) || { cats: [], items: [] };
  $("#hint").textContent =
    "↑ ↓  Select   ·   " + mod + "V to paste after copying";
  $("#go").innerHTML = "Copy " + icon("corner-down-left");
  update();
  input.focus();
}
async function send() {
  const p = rows[pos];
  if (!p || busy) return;
  busy = true;
  try {
    await invoke("put", {
      text: p.text,
      id: p.id,
      quick: true,
    });
  } catch (e) {
    $("#hint").textContent = e;
    busy = false;
  }
}
input.oninput = () => {
  if (db) update();
};
out.onclick = (e) => {
  const b = e.target.closest("button");
  if (b) {
    pos = +b.dataset.index;
    send();
  }
};
$("#go").onclick = () => send();

document.onkeydown = (e) => {
  if (e.isComposing) return;
  if (e.key === "Escape") {
    invoke("dismiss");
    return;
  }
  if (e.key === "Enter") {
    e.preventDefault();
    send();
    return;
  }
  if ((e.metaKey || e.ctrlKey) && e.key === "c") {
    e.preventDefault();
    send();
    return;
  }
  if (["ArrowDown", "ArrowUp"].includes(e.key) && rows.length) {
    e.preventDefault();
    pos = (pos + rows.length + (e.key === "ArrowDown" ? 1 : -1)) % rows.length;
    choose();
  }
};
listen("open-quick", openPanel);
window.addEventListener("focus", () => input.focus());
openPanel().catch((e) => ($("#hint").textContent = String(e)));
