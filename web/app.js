// FileSik page.
// Sends the chosen file to server.py, which runs the C++ program, and shows
// the byte counts that come back. No counting happens in this file.
"use strict";

const MAX_BYTES = 100 * 1024 * 1024; // keep equal to MAX_BYTES in server.py
const TOP_COUNT = 8;

const byId = (id) => document.getElementById(id);
const grid = byId("grid");
const chooseButton = byId("chooseButton");
const fileInput = byId("fileInput");

let counts = null;  // counts[byte] for the current file, or null before the first one
let totalBytes = 0;
let busy = false;
let current = -1;   // the byte highlighted on the map

// ---------- Text helpers ----------

const NAMES = { 0: "null", 9: "tab", 10: "newline", 13: "return", 32: "space", 127: "delete" };

const isVisible = (byte) => byte > 32 && byte < 127;

// The character for a byte, or a word for the ones you cannot see.
function byteName(byte) {
  if (isVisible(byte)) return String.fromCharCode(byte);
  return NAMES[byte] || "";
}

const formatNumber = (n) => n.toLocaleString("en-US");

function formatSize(bytes) {
  if (bytes < 1024) return bytes === 1 ? "1 byte" : `${bytes} bytes`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatShare(count) {
  const percent = (count / totalBytes) * 100;
  return percent < 0.1 ? "<0.1%" : `${percent.toFixed(1)}%`;
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// ---------- Byte map ----------

const cells = [];
for (let byte = 0; byte < 256; byte++) {
  const cell = element("div", "cell");
  cell.style.setProperty("--row", Math.floor(byte / 16));
  cell.append(element("i"), element("b", "", isVisible(byte) ? byteName(byte) : ""));
  cells.push(cell);
}
grid.append(...cells);

function drawMap() {
  const max = Math.max(...counts);
  grid.classList.add("has-file");
  cells.forEach((cell, byte) => {
    // The square root keeps rare bytes visible next to very common ones.
    const side = counts[byte] === 0 ? 0 : 0.14 + 0.86 * Math.sqrt(counts[byte] / max);
    cell.style.setProperty("--side", side.toFixed(3));
    cell.classList.toggle("large", side >= 0.6);
  });
}

function describe(byte) {
  const name = byteName(byte);
  const label = name ? `Byte ${byte} (${name})` : `Byte ${byte}`;
  if (!counts) return `${label}. Choose a file to see how often it appears.`;
  const count = counts[byte];
  if (count === 0) return `${label} does not appear in this file.`;
  return `${label} appears ${formatNumber(count)} ${count === 1 ? "time" : "times"}, ${formatShare(count)} of the file.`;
}

function select(byte) {
  if (current >= 0) cells[current].classList.remove("current");
  current = byte;
  if (byte >= 0) cells[byte].classList.add("current");
  showReadout();
}

function showReadout() {
  if (current >= 0) byId("readout").textContent = describe(current);
  else if (counts) byId("readout").textContent = "A bigger square means the byte appears more often. Point at one for its count.";
  else byId("readout").textContent = "One cell for each of the 256 possible bytes.";
}

grid.addEventListener("pointermove", (event) => {
  const byte = cells.indexOf(event.target.closest(".cell"));
  if (byte >= 0 && byte !== current) select(byte);
});
grid.addEventListener("pointerdown", (event) => {
  const byte = cells.indexOf(event.target.closest(".cell"));
  if (byte >= 0) select(byte);
});
grid.addEventListener("pointerleave", (event) => {
  if (event.pointerType === "mouse") select(-1);
});
grid.addEventListener("blur", () => select(-1));
grid.addEventListener("keydown", (event) => {
  const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -16, ArrowDown: 16 }[event.key];
  if (!step) return;
  event.preventDefault();
  const next = current < 0 ? 0 : current + step;
  if (next >= 0 && next < 256) select(next);
});

// ---------- Results ----------

function showResult(file, result) {
  totalBytes = result.totalBytes;
  counts = new Array(256).fill(0);
  for (const { byte, count } of result.counts) counts[byte] = count;

  byId("factName").textContent = file.name;
  byId("factSize").textContent = formatSize(totalBytes);
  byId("factUnique").textContent = `${result.counts.length} of 256`;
  byId("facts").hidden = false;
  chooseButton.textContent = "Choose another file";

  drawMap();
  select(-1);

  const sorted = [...result.counts].sort((a, b) => b.count - a.count || a.byte - b.byte);
  byId("topBytes").replaceChildren(...sorted.slice(0, TOP_COUNT).map(({ byte, count }) => {
    const row = element("li");
    const track = element("span", "track");
    const bar = element("span", "bar");
    bar.style.width = `${(count / sorted[0].count) * 100}%`;
    track.append(bar);
    row.append(
      element("span", "name", byteName(byte) || `byte ${byte}`),
      track,
      element("span", "number", `${formatNumber(count)} (${formatShare(count)})`),
    );
    return row;
  }));

  byId("allSummary").textContent = `All bytes in this file (${sorted.length})`;
  byId("allBytes").replaceChildren(...sorted.map(({ byte, count }) => {
    const row = element("tr");
    for (const text of [byte, byteName(byte), formatNumber(count), formatShare(count)]) {
      row.append(element("td", "", text));
    }
    return row;
  }));
  byId("results").hidden = sorted.length === 0;
}

function showError(message) {
  byId("error").textContent = message;
  byId("error").hidden = message === "";
}

// ---------- Sending the file ----------

async function analyze(file) {
  if (busy) return;
  showError("");
  if (file.size > MAX_BYTES) {
    showError(`${file.name} is larger than 100 MB. Choose a smaller file.`);
    return;
  }

  busy = true;
  chooseButton.setAttribute("aria-disabled", "true");
  byId("status").textContent = `Counting bytes in ${file.name}`;
  let done = "";
  try {
    const response = await fetch("/api/analyze", { method: "POST", body: file });
    const result = await response.json();
    if (!response.ok) {
      showError(result.error);
    } else {
      showResult(file, result);
      if (result.totalBytes === 0) done = "This file is empty, so there are no bytes to count.";
    }
  } catch {
    showError("FileSik could not send this file. Check that server.py is still running in the terminal, then try again.");
  } finally {
    busy = false;
    chooseButton.removeAttribute("aria-disabled");
    byId("status").textContent = done;
  }
}

chooseButton.addEventListener("click", () => {
  if (!busy) fileInput.click();
});
fileInput.addEventListener("change", () => {
  if (fileInput.files.length > 0) analyze(fileInput.files[0]);
  fileInput.value = ""; // so choosing the same file again still works
});

// ---------- Drag and drop, anywhere on the page ----------

const hasFiles = (event) => event.dataTransfer.types.includes("Files");

document.addEventListener("dragover", (event) => {
  if (!hasFiles(event)) return;
  event.preventDefault();
  document.body.classList.add("dragging");
});
document.addEventListener("dragleave", (event) => {
  if (event.relatedTarget === null) document.body.classList.remove("dragging");
});
document.addEventListener("drop", (event) => {
  if (!hasFiles(event)) return;
  event.preventDefault();
  document.body.classList.remove("dragging");
  const item = event.dataTransfer.items[0];
  const entry = item.webkitGetAsEntry && item.webkitGetAsEntry();
  if (event.dataTransfer.files.length > 1) showError("Drop one file at a time.");
  else if (entry && entry.isDirectory) showError("That is a folder. Drop a single file instead.");
  else analyze(event.dataTransfer.files[0]);
});

showReadout();
if (location.protocol === "file:") {
  showError("Run “python server.py” in the terminal and open http://localhost:8000. The page needs it to reach the C++ program.");
}
