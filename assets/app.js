const PAGE_COUNT = 22;
const pagePath = (number) => `assets/pages/page-${String(number).padStart(2, "0")}.jpg`;

const reader = document.querySelector(".reader");
const book = document.querySelector("[data-book]");
const stage = document.querySelector("[data-book-stage]");
const mobileFigure = document.querySelector("[data-mobile-page]");
const mobileImage = mobileFigure.querySelector("img");
const previousButton = document.querySelector("[data-prev]");
const nextButton = document.querySelector("[data-next]");
const pageStatus = document.querySelector("[data-page-status]");
const progress = document.querySelector("[data-progress]");
const pagesDialog = document.querySelector("[data-pages-dialog]");
const thumbnailsGrid = document.querySelector("[data-thumbnails-grid]");
const zoomDialog = document.querySelector("[data-zoom-dialog]");
const zoomImage = document.querySelector("[data-zoom-image]");
const zoomLabel = zoomDialog.querySelector("[data-zoom-label]");
const mobileMedia = window.matchMedia("(max-width: 680px)");

let currentSpread = 0;
let currentMobilePage = 1;
let pointerStartX = null;
let pointerStartTime = null;

function createFace(pageNumber, side) {
  const face = document.createElement("div");
  face.className = `page-face page-${side}`;
  face.dataset.page = String(pageNumber);

  const image = document.createElement("img");
  image.src = pagePath(pageNumber);
  image.alt = `Portfolio page ${pageNumber}`;
  image.width = 1240;
  image.height = 1754;
  image.loading = pageNumber <= 3 ? "eager" : "lazy";
  image.decoding = "async";
  face.append(image);
  return face;
}

function buildBook() {
  const fragment = document.createDocumentFragment();

  for (let page = 1; page <= PAGE_COUNT; page += 2) {
    const sheet = document.createElement("div");
    sheet.className = "sheet";
    sheet.dataset.sheet = String((page - 1) / 2);
    sheet.append(createFace(page, "front"));
    if (page + 1 <= PAGE_COUNT) sheet.append(createFace(page + 1, "back"));
    fragment.append(sheet);
  }

  book.append(fragment);
}

function buildThumbnails() {
  const fragment = document.createDocumentFragment();

  for (let page = 1; page <= PAGE_COUNT; page += 1) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "thumbnail";
    button.dataset.goToPage = String(page);
    button.innerHTML = `
      <img src="${pagePath(page)}" alt="Preview of portfolio page ${page}" loading="lazy" width="1240" height="1754">
      <span>${String(page).padStart(2, "0")}</span>
    `;
    fragment.append(button);
  }

  thumbnailsGrid.append(fragment);
}

function spreadLabel() {
  if (currentSpread === 0) return `Cover · 01 / ${PAGE_COUNT}`;
  if (currentSpread === PAGE_COUNT / 2) return `Back cover · ${PAGE_COUNT} / ${PAGE_COUNT}`;
  const left = currentSpread * 2;
  const right = left + 1;
  return `${String(left).padStart(2, "0")}—${String(right).padStart(2, "0")} / ${PAGE_COUNT}`;
}

function desktopVisiblePage() {
  if (currentSpread === 0) return 1;
  if (currentSpread === PAGE_COUNT / 2) return PAGE_COUNT;
  return Math.min(PAGE_COUNT, currentSpread * 2 + 1);
}

function visiblePage() {
  return mobileMedia.matches ? currentMobilePage : desktopVisiblePage();
}

function updateBook() {
  const sheets = [...book.querySelectorAll(".sheet")];
  sheets.forEach((sheet, index) => {
    const isFlipped = index < currentSpread;
    sheet.classList.toggle("flipped", isFlipped);
    sheet.style.zIndex = isFlipped ? String(index + 1) : String(sheets.length - index + 1);
  });

  previousButton.disabled = currentSpread === 0;
  nextButton.disabled = currentSpread === sheets.length;
  pageStatus.textContent = spreadLabel();
  progress.style.width = `${(currentSpread / sheets.length) * 100}%`;
  preloadAround(visiblePage());
}

function updateMobilePage(direction = 1, immediate = false) {
  const render = () => {
    mobileImage.src = pagePath(currentMobilePage);
    mobileImage.alt = `Portfolio page ${currentMobilePage}`;
    if (mobileMedia.matches) {
      pageStatus.textContent = `${String(currentMobilePage).padStart(2, "0")} / ${PAGE_COUNT}`;
      progress.style.width = `${((currentMobilePage - 1) / (PAGE_COUNT - 1)) * 100}%`;
      previousButton.disabled = currentMobilePage === 1;
      nextButton.disabled = currentMobilePage === PAGE_COUNT;
    }
    mobileFigure.classList.remove("changing");
    preloadAround(currentMobilePage);
  };

  if (immediate) {
    render();
    return;
  }

  mobileFigure.style.setProperty("--mobile-direction", `${direction * 1.2}rem`);
  mobileFigure.classList.add("changing");
  window.setTimeout(render, 170);
}

function preloadAround(page) {
  [page - 1, page + 1, page + 2]
    .filter((number) => number >= 1 && number <= PAGE_COUNT)
    .forEach((number) => {
      const image = new Image();
      image.src = pagePath(number);
    });
}

function next() {
  if (mobileMedia.matches) {
    if (currentMobilePage >= PAGE_COUNT) return;
    currentMobilePage += 1;
    updateMobilePage(1);
    return;
  }

  const sheets = book.querySelectorAll(".sheet");
  if (currentSpread >= sheets.length) return;
  sheets[currentSpread]?.classList.add("turning");
  currentSpread += 1;
  updateBook();
  window.setTimeout(() => sheets[currentSpread - 1]?.classList.remove("turning"), 850);
}

function previous() {
  if (mobileMedia.matches) {
    if (currentMobilePage <= 1) return;
    currentMobilePage -= 1;
    updateMobilePage(-1);
    return;
  }

  if (currentSpread <= 0) return;
  currentSpread -= 1;
  const sheet = book.querySelectorAll(".sheet")[currentSpread];
  sheet?.classList.add("turning");
  updateBook();
  window.setTimeout(() => sheet?.classList.remove("turning"), 850);
}

function goToPage(page) {
  const target = Math.max(1, Math.min(PAGE_COUNT, Number(page)));
  currentMobilePage = target;
  currentSpread = target === 1 ? 0 : Math.ceil((target - 1) / 2);
  updateBook();
  updateMobilePage(1, true);
  reader.scrollIntoView({ behavior: "smooth", block: "start" });
}

function showZoom() {
  const page = visiblePage();
  zoomImage.src = pagePath(page);
  zoomImage.alt = `Enlarged portfolio page ${page}`;
  zoomLabel.textContent = `Page ${String(page).padStart(2, "0")} / ${PAGE_COUNT}`;
  zoomDialog.showModal();
  document.body.classList.add("dialog-open");
}

function closeDialog(dialog) {
  dialog.close();
  document.body.classList.remove("dialog-open");
}

previousButton.addEventListener("click", previous);
nextButton.addEventListener("click", next);

stage.addEventListener("click", (event) => {
  const bounds = stage.getBoundingClientRect();
  if (event.clientX < bounds.left + bounds.width / 2) previous();
  else next();
});

stage.addEventListener("dblclick", (event) => {
  event.preventDefault();
  showZoom();
});

[stage, mobileFigure].forEach((element) => {
  element.addEventListener("pointerdown", (event) => {
    pointerStartX = event.clientX;
    pointerStartTime = performance.now();
  });

  element.addEventListener("pointerup", (event) => {
    if (pointerStartX === null) return;
    const distance = event.clientX - pointerStartX;
    const elapsed = performance.now() - pointerStartTime;
    pointerStartX = null;
    pointerStartTime = null;
    if (Math.abs(distance) < 48 || elapsed > 700) return;
    if (distance < 0) next();
    else previous();
  });
});

mobileFigure.addEventListener("click", showZoom);

document.querySelector("[data-thumbnails]").addEventListener("click", () => {
  pagesDialog.showModal();
  document.body.classList.add("dialog-open");
});

document.querySelector("[data-close-pages]").addEventListener("click", () => closeDialog(pagesDialog));
document.querySelector("[data-zoom]").addEventListener("click", showZoom);
document.querySelector("[data-close-zoom]").addEventListener("click", () => closeDialog(zoomDialog));

thumbnailsGrid.addEventListener("click", (event) => {
  const target = event.target.closest("[data-go-to-page]");
  if (!target) return;
  closeDialog(pagesDialog);
  goToPage(target.dataset.goToPage);
});

document.querySelector("[data-fullscreen]").addEventListener("click", async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await reader.requestFullscreen();
  } catch {
    // Fullscreen is optional and can be blocked by browser policy.
  }
});

[pagesDialog, zoomDialog].forEach((dialog) => {
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) closeDialog(dialog);
  });

  dialog.addEventListener("close", () => document.body.classList.remove("dialog-open"));
});

document.addEventListener("keydown", (event) => {
  if (pagesDialog.open || zoomDialog.open) return;
  if (event.key === "ArrowRight" || event.key === "PageDown") next();
  if (event.key === "ArrowLeft" || event.key === "PageUp") previous();
  if (event.key === "Home") goToPage(1);
  if (event.key === "End") goToPage(PAGE_COUNT);
  if (event.key.toLowerCase() === "f") document.querySelector("[data-fullscreen]").click();
});

mobileMedia.addEventListener("change", () => {
  if (mobileMedia.matches) {
    currentMobilePage = desktopVisiblePage();
    updateMobilePage(1, true);
  } else {
    currentSpread = currentMobilePage === 1 ? 0 : Math.ceil((currentMobilePage - 1) / 2);
    updateBook();
  }
});

buildBook();
buildThumbnails();
updateBook();
updateMobilePage(1, true);
