import { PDFS } from "./data.js";

const fallbackToc = {
  theory1: ["Distributed Data Systems", "HDFS", "MapReduce", "Consistency", "Big Data Sustainability"],
  theory2: ["Sustainability Algorithms", "LSTM", "Genetic Algorithms", "Random Forest", "AMOSO", "Comparative Analysis"],
  lab1: ["Global Energy Dataset", "Cleaning", "Exploration", "Visualization", "Findings"],
  lab2: ["Problem Statement", "Dataset", "Hadoop Setup", "MapReduce Jobs", "Results", "Recommendations"]
};

export async function createPdfViewer(container, initialDoc = "theory1") {
  if (!container) return;
  let docId = initialDoc;
  let pdf = null;
  let pageNumber = 1;
  let scale = 1.15;
  let dark = true;
  let isFullscreen = false;
  let fitMode = "page"; // "page" = fit to available height

  container.innerHTML = `
    <div class="pdf-viewer">
      <div class="progress-track"><div class="progress-bar" data-pdf-progress></div></div>
      <div class="pdf-toolbar">
        <div class="pdf-toolbar-group">
          <strong data-pdf-title>${PDFS[docId].title}</strong>
        </div>
        <div class="pdf-toolbar-group">
          <button class="icon-button" data-pdf-prev title="Previous page">‹</button>
          <span class="mono" data-pdf-page>1 / ${PDFS[docId].pages}</span>
          <button class="icon-button" data-pdf-next title="Next page">›</button>
          <button class="icon-button" data-pdf-zoom-out title="Zoom out">−</button>
          <button class="icon-button" data-pdf-zoom-in title="Zoom in">+</button>
          <button class="icon-button" data-pdf-fit title="Fit to page">⊡</button>
          <button class="icon-button" data-pdf-theme title="Toggle reader theme">◐</button>
          <button class="icon-button pdf-fullscreen-btn" data-pdf-fullscreen title="Toggle fullscreen">⛶</button>
        </div>
      </div>
      <div class="pdf-shell">
        <nav class="pdf-toc" data-pdf-toc aria-label="PDF table of contents"></nav>
        <div class="pdf-stage" data-pdf-stage><canvas data-pdf-canvas></canvas></div>
      </div>
    </div>
  `;

  const viewer = container.querySelector(".pdf-viewer");
  const title = container.querySelector("[data-pdf-title]");
  const pageText = container.querySelector("[data-pdf-page]");
  const progress = container.querySelector("[data-pdf-progress]");
  const toc = container.querySelector("[data-pdf-toc]");
  const stage = container.querySelector("[data-pdf-stage]");
  const canvas = container.querySelector("[data-pdf-canvas]");
  const ctx = canvas.getContext("2d");
  const fullscreenBtn = container.querySelector("[data-pdf-fullscreen]");

  async function buildToc() {
    let items = [];
    try {
      const outline = await pdf.getOutline();
      items = outline?.slice(0, 12).map((item, index) => ({ title: item.title, page: index + 1 })) ?? [];
    } catch {
      items = [];
    }
    if (!items.length) {
      const labels = fallbackToc[docId] ?? ["Start"];
      const step = Math.max(1, Math.floor(pdf.numPages / labels.length));
      items = labels.map((label, index) => ({ title: label, page: Math.min(pdf.numPages, index * step + 1) }));
    }
    toc.innerHTML = items.map((item) => `<button data-page="${item.page}">${item.title}</button>`).join("");
    toc.querySelectorAll("button").forEach((button) => button.addEventListener("click", () => {
      pageNumber = Number(button.dataset.page);
      renderPage();
    }));
  }

  function computeScale() {
    if (fitMode !== "page" || !pdf) return scale;
    // Measure available height in the stage area
    const stageRect = stage.getBoundingClientRect();
    const availableHeight = stageRect.height - 32; // padding
    const availableWidth = stageRect.width - 32;
    // We don't have the page yet during initial compute, use a reasonable default
    return scale;
  }

  async function renderPage() {
    const page = await pdf.getPage(pageNumber);

    // If fitMode is "page", calculate scale to fit the visible stage area
    let renderScale = scale;
    if (fitMode === "page") {
      const stageRect = stage.getBoundingClientRect();
      const availableHeight = stageRect.height - 32;
      const availableWidth = stageRect.width - 32;
      const defaultViewport = page.getViewport({ scale: 1 });
      const scaleByHeight = availableHeight / defaultViewport.height;
      const scaleByWidth = availableWidth / defaultViewport.width;
      renderScale = Math.min(scaleByHeight, scaleByWidth);
      if (renderScale < 0.3) renderScale = scale; // fallback if stage not measured yet
    }

    const viewport = page.getViewport({ scale: renderScale });
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    await page.render({ canvasContext: ctx, viewport }).promise;
    pageText.textContent = `${pageNumber} / ${pdf.numPages}`;
    progress.style.width = `${(pageNumber / pdf.numPages) * 100}%`;
    toc.querySelectorAll("button").forEach((button) => button.classList.toggle("active", Number(button.dataset.page) === pageNumber));

    // Scroll stage to top when changing pages
    stage.scrollTop = 0;
  }

  async function load(doc) {
    docId = doc;
    pageNumber = 1;
    title.textContent = PDFS[docId].title;
    pdf = await pdfjsLib.getDocument(PDFS[docId].file).promise;
    await buildToc();
    await renderPage();
  }

  // Navigation
  container.querySelector("[data-pdf-prev]").addEventListener("click", () => {
    pageNumber = Math.max(1, pageNumber - 1);
    renderPage();
  });
  container.querySelector("[data-pdf-next]").addEventListener("click", () => {
    pageNumber = Math.min(pdf.numPages, pageNumber + 1);
    renderPage();
  });

  // Zoom: switch to manual scale mode
  container.querySelector("[data-pdf-zoom-out]").addEventListener("click", () => {
    fitMode = "manual";
    scale = Math.max(0.5, scale - 0.15);
    renderPage();
  });
  container.querySelector("[data-pdf-zoom-in]").addEventListener("click", () => {
    fitMode = "manual";
    scale = Math.min(3.0, scale + 0.15);
    renderPage();
  });

  // Fit-to-page toggle
  container.querySelector("[data-pdf-fit]").addEventListener("click", () => {
    fitMode = fitMode === "page" ? "manual" : "page";
    renderPage();
  });

  // Theme toggle
  container.querySelector("[data-pdf-theme]").addEventListener("click", () => {
    dark = !dark;
    stage.classList.toggle("light", !dark);
  });

  // Fullscreen toggle
  fullscreenBtn.addEventListener("click", () => {
    isFullscreen = !isFullscreen;
    viewer.classList.toggle("fullscreen", isFullscreen);
    fullscreenBtn.textContent = isFullscreen ? "✕" : "⛶";
    fullscreenBtn.title = isFullscreen ? "Exit fullscreen" : "Toggle fullscreen";
    document.body.style.overflow = isFullscreen ? "hidden" : "";
    // Re-render after layout change to recalculate fit
    requestAnimationFrame(() => renderPage());
  });

  // Keyboard navigation
  container.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      pageNumber = Math.max(1, pageNumber - 1);
      renderPage();
    } else if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      pageNumber = Math.min(pdf.numPages, pageNumber + 1);
      renderPage();
    } else if (event.key === "Escape" && isFullscreen) {
      fullscreenBtn.click();
    }
  });

  // Re-render on window resize for fit mode
  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (fitMode === "page" && pdf) renderPage();
    }, 150);
  });

  container.loadPdfDocument = load;
  await load(docId);
}

export function renderTheory(app) {
  app.innerHTML = `
    <section class="page active theory-page">
      <div>
        <span class="section-kicker">Module 4</span>
        <h2>Theory Hub</h2>
        <p>The four available PDFs are treated as the four reading tabs. Files are embedded with PDF.js; their content is not modified.</p>
      </div>
      <div class="tab-list" id="pdf-tabs">
        ${Object.values(PDFS).map((doc) => `<button class="tab-button" data-doc="${doc.id}">${doc.title} <span class="mono">(${doc.pages}p)</span></button>`).join("")}
      </div>
      <div id="theory-viewer" style="margin-top:1rem"></div>
    </section>
  `;
  const viewer = document.getElementById("theory-viewer");
  createPdfViewer(viewer, "theory1").then(() => {
    const tabs = document.querySelectorAll("#pdf-tabs button");
    tabs[0]?.classList.add("active");
    tabs.forEach((tab) => tab.addEventListener("click", () => {
      tabs.forEach((item) => item.classList.remove("active"));
      tab.classList.add("active");
      viewer.loadPdfDocument(tab.dataset.doc);
    }));
  });
}
