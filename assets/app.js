const PAGE_COUNT = 22;
const PAGE_RATIO = 1240 / 1754;
const MOBILE = window.matchMedia("(max-width: 680px)");
const formatPage = (page) => String(page).padStart(2, "0");
const pagePath = (page) => `assets/pages/page-${formatPage(page)}.jpg`;

const reader = document.querySelector(".reader");
const shell = reader.querySelector(".reader-shell");
const book = reader.querySelector("[data-book]");
const stage = reader.querySelector("[data-book-stage]");
const mobileFigure = reader.querySelector("[data-mobile-page]");
const mobileImage = mobileFigure.querySelector("img");
const previousButton = reader.querySelector("[data-prev]");
const nextButton = reader.querySelector("[data-next]");
const pageStatus = reader.querySelector("[data-page-status]");
const progress = reader.querySelector("[data-progress]");
const pagesDialog = reader.querySelector("[data-pages-dialog]");
const thumbnailsGrid = reader.querySelector("[data-thumbnails-grid]");
const fullscreenButton = reader.querySelector("[data-fullscreen]");
const zoomView = reader.querySelector("[data-zoom-view]");
const zoomSpread = reader.querySelector("[data-zoom-spread]");
const zoomTrigger = reader.querySelector("[data-zoom-trigger]");
const zoomChoice = zoomTrigger.parentElement;
const zoomOptions = reader.querySelector("[data-zoom-options]");
const zoomChoices = [...zoomOptions.querySelectorAll("[data-scale]")];
const zoomOut = reader.querySelector("[data-zoom-out]");
const zoomIn = reader.querySelector("[data-zoom-in]");
const zoomLevels = zoomChoices.map((choice) => Number(choice.dataset.scale));

let currentPage = 1;
let zoomIndex = 0;
let pan = null;

const spreadFor = (page) => Math.floor(page / 2);

function visiblePages() {
  if (MOBILE.matches || currentPage === 1 || currentPage === PAGE_COUNT) return [currentPage];
  const left = spreadFor(currentPage) * 2;
  return [left, left + 1];
}

function pageImage(page) {
  const image = new Image(1240, 1754);
  image.src = pagePath(page);
  image.alt = page === 1 ? "Front cover" : page === PAGE_COUNT ? "Back cover" : `Portfolio page ${page}`;
  image.decoding = "async";
  image.draggable = false;
  return image;
}

function buildBook() {
  const sheets = [];
  // Each physical sheet has an odd-numbered front and the next even-numbered back.
  for (let page = 1; page < PAGE_COUNT; page += 2) {
    const sheet = document.createElement("div");
    sheet.className = "sheet";

    for (const [side, number] of [["front", page], ["back", page + 1]]) {
      const face = document.createElement("div");
      face.className = `page-face page-${side}`;
      face.dataset.page = number;
      const image = pageImage(number);
      image.loading = number <= 3 ? "eager" : "lazy";
      face.append(image);
      sheet.append(face);
    }
    sheets.push(sheet);
  }
  book.append(...sheets);
  return sheets;
}

function buildThumbnails() {
  for (let page = 1; page <= PAGE_COUNT; page += 1) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "thumbnail";
    button.dataset.goToPage = page;
    const image = pageImage(page);
    image.alt = "";
    image.loading = "lazy";
    const label = document.createElement("span");
    label.textContent = `Page ${formatPage(page)}`;
    button.append(image, label);
    thumbnailsGrid.append(button);
  }
}

const sheets = buildBook();
buildThumbnails();

function updateBook(pages) {
  const spread = spreadFor(currentPage);
  sheets.forEach((sheet, index) => {
    const flipped = index < spread;
    sheet.classList.toggle("flipped", flipped);
    sheet.style.zIndex = flipped ? index + 1 : sheets.length - index + 1;
    for (const face of sheet.children) {
      face.setAttribute("aria-hidden", String(!pages.includes(Number(face.dataset.page))));
    }
  });
}

function layoutZoom(anchor = { x: 0.5, y: 0 }) {
  if (zoomView.hidden) return;
  const ratio = PAGE_RATIO * zoomSpread.childElementCount;
  const inset = 32;
  const fitWidth = Math.min(shell.clientWidth - inset, (shell.clientHeight - inset) * ratio);
  zoomSpread.style.width = `${Math.max(1, fitWidth) * zoomLevels[zoomIndex]}px`;
  zoomView.scrollLeft = zoomView.scrollWidth * anchor.x - zoomView.clientWidth / 2;
  zoomView.scrollTop = anchor.y === 0 ? 0 : zoomView.scrollHeight * anchor.y - zoomView.clientHeight / 2;
}

function renderZoom(pages, anchor) {
  const current = [...zoomSpread.children].map((image) => Number(image.dataset.page));
  if (current.join() !== pages.join()) {
    zoomSpread.replaceChildren(...pages.map((page) => {
      const image = pageImage(page);
      image.dataset.page = page;
      return image;
    }));
  }
  layoutZoom(anchor);
}

function setZoom(index) {
  const wasFit = zoomView.hidden;
  const anchor = wasFit ? undefined : {
    x: (zoomView.scrollLeft + zoomView.clientWidth / 2) / zoomView.scrollWidth,
    y: (zoomView.scrollTop + zoomView.clientHeight / 2) / zoomView.scrollHeight,
  };
  zoomIndex = Math.max(0, Math.min(zoomLevels.length - 1, index));
  const label = zoomChoices[zoomIndex].textContent;
  zoomTrigger.textContent = label;
  zoomTrigger.setAttribute("aria-label", `Zoom level: ${label}`);
  zoomChoices.forEach((choice, position) => choice.setAttribute("aria-pressed", String(position === zoomIndex)));
  zoomOut.disabled = zoomIndex === 0;
  zoomIn.disabled = zoomIndex === zoomLevels.length - 1;
  reader.classList.toggle("is-zoomed", zoomIndex > 0);
  zoomView.hidden = zoomIndex === 0;
  if (!zoomView.hidden) {
    renderZoom(visiblePages(), anchor);
    if (wasFit && document.fullscreenElement !== reader) {
      reader.scrollIntoView({ behavior: "instant", block: "start" });
    }
  }
}

function renderPage() {
  const pages = visiblePages();
  const first = pages[0];
  const last = pages.at(-1);
  updateBook(pages);
  if (MOBILE.matches && mobileImage.getAttribute("src") !== pagePath(first)) {
    mobileImage.src = pagePath(first);
    mobileImage.alt = `Portfolio page ${first}`;
  }
  previousButton.disabled = first === 1;
  nextButton.disabled = last === PAGE_COUNT;
  pageStatus.textContent = `${pages.map(formatPage).join("–")} / ${PAGE_COUNT}`;
  progress.style.width = `${((last - 1) / (PAGE_COUNT - 1)) * 100}%`;
  if (!zoomView.hidden) renderZoom(pages);
  for (const page of [first - 1, last + 1, last + 2]) {
    if (page > 0 && page <= PAGE_COUNT) pageImage(page);
  }
}

function goToPage(page) {
  currentPage = Math.max(1, Math.min(PAGE_COUNT, page));
  renderPage();
}

function turn(direction) {
  const pages = visiblePages();
  const page = direction > 0 ? pages.at(-1) + 1 : pages[0] - 1;
  if (page < 1 || page > PAGE_COUNT) return;

  if (!MOBILE.matches && zoomView.hidden) {
    const sheet = sheets[Math.min(spreadFor(currentPage), spreadFor(page))];
    sheet.classList.add("turning");
    window.setTimeout(() => sheet.classList.remove("turning"), 850);
  }
  goToPage(page);
}

previousButton.addEventListener("click", () => turn(-1));
nextButton.addEventListener("click", () => turn(1));
zoomOut.addEventListener("click", () => setZoom(zoomIndex - 1));
zoomIn.addEventListener("click", () => setZoom(zoomIndex + 1));

function toggleZoomOptions(open, restoreFocus = false) {
  zoomOptions.hidden = !open;
  zoomTrigger.setAttribute("aria-expanded", String(open));
  if (open) zoomChoices[zoomIndex].focus({ preventScroll: true });
  else if (restoreFocus) zoomTrigger.focus({ preventScroll: true });
}

zoomTrigger.addEventListener("click", () => toggleZoomOptions(zoomOptions.hidden, true));
zoomChoices.forEach((choice, index) => {
  choice.addEventListener("click", () => {
    setZoom(index);
    toggleZoomOptions(false, true);
  });
});

zoomOptions.addEventListener("keydown", (event) => {
  const index = zoomChoices.indexOf(event.target);
  if (event.key === "Escape") {
    toggleZoomOptions(false, true);
  } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    const direction = event.key === "ArrowDown" ? 1 : -1;
    zoomChoices[(index + direction + zoomChoices.length) % zoomChoices.length].focus({ preventScroll: true });
  } else {
    return;
  }
  event.preventDefault();
  event.stopPropagation();
});

function dismissZoomOptionsOutside(event) {
  if (!zoomOptions.hidden && !zoomChoice.contains(event.target)) toggleZoomOptions(false);
}

// A touch can blur the focused option before its click, without focusing another element.
document.addEventListener("focusin", dismissZoomOptionsOutside);
document.addEventListener("pointerdown", dismissZoomOptionsOutside);

for (const surface of [stage, mobileFigure]) {
  let start = null;
  let swiped = false;
  surface.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    start = { x: event.clientX, y: event.clientY };
    swiped = false;
  });
  surface.addEventListener("pointercancel", () => { start = null; });
  surface.addEventListener("pointerup", (event) => {
    if (!start) return;
    const x = event.clientX - start.x;
    const y = event.clientY - start.y;
    start = null;
    swiped = Math.abs(x) > 48 && Math.abs(x) > Math.abs(y);
    if (swiped) turn(x < 0 ? 1 : -1);
  });
  surface.addEventListener("click", (event) => {
    if (swiped) return;
    if (surface === mobileFigure) {
      setZoom(1);
      return;
    }
    const bounds = book.getBoundingClientRect();
    turn(event.clientX < bounds.left + bounds.width / 2 ? -1 : 1);
  });
}

zoomView.addEventListener("pointerdown", (event) => {
  if (event.pointerType !== "mouse" || event.button !== 0) return;
  pan = {
    x: event.clientX + zoomView.scrollLeft,
    y: event.clientY + zoomView.scrollTop,
  };
  zoomView.setPointerCapture(event.pointerId);
  zoomView.classList.add("is-panning");
});

zoomView.addEventListener("pointermove", (event) => {
  if (!pan) return;
  zoomView.scrollLeft = pan.x - event.clientX;
  zoomView.scrollTop = pan.y - event.clientY;
});

zoomView.addEventListener("lostpointercapture", () => {
  pan = null;
  zoomView.classList.remove("is-panning");
});

reader.querySelector("[data-thumbnails]").addEventListener("click", () => {
  const pages = visiblePages();
  for (const thumbnail of thumbnailsGrid.children) {
    thumbnail.classList.toggle("is-current", pages.includes(Number(thumbnail.dataset.goToPage)));
  }
  pagesDialog.showModal();
  document.body.classList.add("dialog-open");
});

reader.querySelector("[data-close-pages]").addEventListener("click", () => pagesDialog.close());
pagesDialog.addEventListener("close", () => document.body.classList.remove("dialog-open"));

thumbnailsGrid.addEventListener("click", (event) => {
  const target = event.target.closest("[data-go-to-page]");
  if (!target) return;
  goToPage(Number(target.dataset.goToPage));
  pagesDialog.close();
});

fullscreenButton.hidden = !document.fullscreenEnabled;
fullscreenButton.addEventListener("click", async () => {
  try {
    if (document.fullscreenElement === reader) await document.exitFullscreen();
    else await reader.requestFullscreen();
  } catch {
    // Some browser embeds block fullscreen.
  }
});

document.addEventListener("fullscreenchange", () => {
  const active = document.fullscreenElement === reader;
  fullscreenButton.setAttribute("aria-pressed", String(active));
  fullscreenButton.title = active ? "Exit full screen" : "Full screen";
  fullscreenButton.setAttribute("aria-label", fullscreenButton.title);
});

document.addEventListener("keydown", (event) => {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey ||
      pagesDialog.open || !zoomOptions.hidden ||
      event.target.closest?.("input, select, textarea, [contenteditable]")) return;

  const bounds = reader.getBoundingClientRect();
  const middle = window.innerHeight / 2;
  if (!reader.contains(event.target) && !(bounds.top <= middle && bounds.bottom > middle)) return;

  switch (event.key) {
    case "ArrowRight":
    case "PageDown": turn(1); break;
    case "ArrowLeft":
    case "PageUp": turn(-1); break;
    case "Home": goToPage(1); break;
    case "End": goToPage(PAGE_COUNT); break;
    case "+": setZoom(zoomIndex + 1); break;
    case "-": setZoom(zoomIndex - 1); break;
    case "0": setZoom(0); break;
    case "Escape":
      if (zoomView.hidden || document.fullscreenElement) return;
      setZoom(0);
      break;
    case "f":
      if (fullscreenButton.hidden) return;
      fullscreenButton.click();
      break;
    default: return;
  }
  event.preventDefault();
});

MOBILE.addEventListener("change", renderPage);
new ResizeObserver(() => layoutZoom()).observe(shell);
setZoom(0);
renderPage();
