import { loadData } from "./data.js";
import { renderDashboard } from "./dashboard.js";
import { renderHadoop } from "./hadoop.js";
import { renderAlgorithms } from "./algorithms.js";
import { renderTheory } from "./theory.js";
import { renderSimulation } from "./simulation.js";

const app = document.querySelector("#app");
const nav = document.querySelector("#main-nav");
const navToggle = document.querySelector("#nav-toggle");

const state = {
  route: "home",
  city: "Delhi",
  year: 2020,
  charts: new Map()
};

let data;

function destroyCharts() {
  state.charts.forEach((chart) => chart.destroy());
  state.charts.clear();
}

export function setState(next) {
  Object.assign(state, next);
  renderRoute();
}

export function makeChart(id, config) {
  const canvas = document.getElementById(id);
  if (!canvas || !window.Chart) return null;
  const existing = state.charts.get(id);
  if (existing) existing.destroy();
  const chart = new Chart(canvas, config);
  state.charts.set(id, chart);
  return chart;
}

function shell(pageClass, body) {
  return `<section class="page active ${pageClass}">${body}</section>`;
}

function renderHome() {
  app.innerHTML = shell("home-page", `
    <div class="hero">
      <div class="hero-content">
        <span class="section-kicker">Data-Driven Sustainability</span>
        <h1>Intelligence for cleaner cities.</h1>
        <p>
          A unified research workspace for Indian air quality analytics: real Hadoop MapReduce outputs,
          spatial dashboards, algorithm theory, AMOSO decision loops, and PDF.js-powered reading.
        </p>
        <div class="chip-row">
          <span class="chip">26 cities</span>
          <span class="chip">5 MapReduce jobs</span>
          <span class="chip">4 PDF documents</span>
          <span class="chip">GitHub Pages ready</span>
        </div>
        <div class="module-grid">
          ${[
            ["Dashboard", "#dashboard", "Live city context, map markers, metric cards, and temporal charts."],
            ["Hadoop", "#hadoop", "Split-screen analytics using the exact TSV outputs and Lab2 report."],
            ["Algorithms", "#algorithms", "Interactive LSTM, GA, RF, RL, GNN, BO, and AMOSO visuals."],
            ["Theory", "#theory", "Enhanced PDF.js reader for Theory 1, Theory 2, Lab 1, and Lab 2."],
            ["Simulation", "#simulation", "Policy sliders grounded in selected-city AQI baselines."]
          ].map(([title, href, text]) => `
            <a class="module-card" href="${href}">
              <span class="section-kicker">Module</span>
              <b>${title}</b>
              <span>${text}</span>
            </a>
          `).join("")}
        </div>
      </div>
    </div>
  `);
}

function renderAbout() {
  app.innerHTML = shell("about-page", `
    <div class="grid cols-2">
      <div>
        <span class="section-kicker">About</span>
        <h2>Built for research presentation and exploration.</h2>
        <p>
          This static web platform integrates the Hadoop Air Quality project, theory PDFs,
          algorithm explanations, and sustainability simulation into one deployable experience.
        </p>
      </div>
      <div class="glass control-panel">
        <h3>Namburi Achyuth Krishna</h3>
        <p class="mono">252CS022</p>
        <p>MTech CSE, NITK Surathkal</p>
        <div class="chip-row">
          <span class="chip">Apache Hadoop 3.2.1</span>
          <span class="chip">MapReduce</span>
          <span class="chip">PDF.js</span>
          <span class="chip">Chart.js</span>
          <span class="chip">Leaflet</span>
        </div>
      </div>
    </div>
  `);
}

function renderRoute() {
  if (!data) return;
  destroyCharts();
  nav.querySelectorAll("a").forEach((link) => {
    link.classList.toggle("active", link.dataset.route === state.route);
  });

  if (state.route === "dashboard") renderDashboard(app, data, state, setState, makeChart);
  else if (state.route === "hadoop") renderHadoop(app, data, state, setState, makeChart);
  else if (state.route === "algorithms") renderAlgorithms(app);
  else if (state.route === "theory") renderTheory(app);
  else if (state.route === "simulation") renderSimulation(app, data, state, setState);
  else if (state.route === "about") renderAbout();
  else renderHome();
  app.focus({ preventScroll: true });
}

function readRoute() {
  const route = location.hash.replace("#", "") || "home";
  state.route = ["home", "dashboard", "hadoop", "algorithms", "theory", "simulation", "about"].includes(route) ? route : "home";
  renderRoute();
}

navToggle.addEventListener("click", () => nav.classList.toggle("open"));
nav.addEventListener("click", () => nav.classList.remove("open"));
window.addEventListener("hashchange", readRoute);

if (window.pdfjsLib) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
}

loadData()
  .then((loaded) => {
    data = loaded;
    readRoute();
  })
  .catch((error) => {
    app.innerHTML = `<section class="page active"><div class="glass control-panel"><h2>Data load failed</h2><p>${error.message}</p></div></section>`;
  });
