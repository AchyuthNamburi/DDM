import { CITY_COORDS, derivedMetrics, hourlySeries, seasonalMonthly, severityFor, yoyFor } from "./data.js";

const monthLabels = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function cityOptions(data, selected) {
  return data.cities.map((city) => `<option value="${city}" ${city === selected ? "selected" : ""}>${city}</option>`).join("");
}

function metricCards(data, state) {
  const metrics = derivedMetrics(data, state.city, state.year);
  return `
    <div class="grid cols-4">
      <article class="metric-card"><span>AQI baseline</span><strong>${metrics.aqi.toFixed(1)}</strong><small>Latest value up to ${state.year}</small></article>
      <article class="metric-card"><span>CO2 signal</span><strong>${metrics.co2.toFixed(2)} Mt</strong><small>Derived from AQI severity pressure</small></article>
      <article class="metric-card"><span>Energy load</span><strong>${metrics.energy.toFixed(0)} GWh</strong><small>Urban demand risk index</small></article>
      <article class="metric-card"><span>Water resilience</span><strong>${metrics.water.toFixed(0)}%</strong><small>Inverse stress indicator</small></article>
    </div>
  `;
}

function chartOptions(title, yTitle) {
  return {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { labels: { color: "#dbeafe" } },
      title: { display: true, text: title, color: "#eef6ff", font: { size: 15 } }
    },
    scales: {
      x: { ticks: { color: "#9fb0c7" }, grid: { color: "rgba(148,163,184,.12)" } },
      y: { title: { display: true, text: yTitle, color: "#9fb0c7" }, ticks: { color: "#9fb0c7" }, grid: { color: "rgba(148,163,184,.12)" } }
    }
  };
}

let map;
let markers = new Map();

function renderMap(data, state) {
  const target = document.getElementById("map");
  if (!target || !window.L) return;
  if (map) map.remove();
  markers = new Map();
  map = L.map(target, { scrollWheelZoom: false }).setView([22.5, 79], 5);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap"
  }).addTo(map);
  data.cities.forEach((city) => {
    const severity = severityFor(data, city).severityScore;
    const color = severity > 100 ? "#ff6b35" : severity > 40 ? "#f59e0b" : "#00ff88";
    const marker = L.circleMarker(CITY_COORDS[city], {
      radius: Math.max(5, Math.min(15, 5 + severity / 18)),
      color,
      fillColor: color,
      fillOpacity: 0.72,
      weight: 2
    }).addTo(map).bindTooltip(`${city}: severity ${severity}`);
    marker.on("click", () => document.dispatchEvent(new CustomEvent("city-change", { detail: city })));
    markers.set(city, marker);
  });
  markers.forEach((marker, city) => marker.setStyle({ weight: city === state.city ? 5 : 2, fillOpacity: city === state.city ? 0.95 : 0.62 }));
  map.flyTo(CITY_COORDS[state.city], 7, { duration: 0.8 });
  setTimeout(() => map.invalidateSize(), 50);
}

export function renderDashboard(app, data, state, setState, makeChart) {
  app.innerHTML = `
    <section class="page active">
      <div class="grid" style="gap:1.2rem">
        <div>
          <span class="section-kicker">Module 1</span>
          <h2>Interactive Sustainability Dashboard</h2>
          <p>${data.source} City selection controls the map, metrics, and three linked charts.</p>
        </div>
        <div class="dashboard-layout">
          <aside class="control-panel">
            <div class="field">
              <label for="city-select">City</label>
              <select id="city-select">${cityOptions(data, state.city)}</select>
            </div>
            <div class="field" style="margin-top:1rem">
              <label for="year-slider">Year limit: <b id="year-label">${state.year}</b></label>
              <input id="year-slider" type="range" min="2015" max="2020" value="${state.year}" step="1">
            </div>
            <div class="chip-row" style="margin-top:1rem">
              <span class="chip">Severity: ${severityFor(data, state.city).severityScore}</span>
              <span class="chip">Days: ${severityFor(data, state.city).totalDays}</span>
            </div>
          </aside>
          <div id="map" aria-label="Indian city air quality map"></div>
        </div>
        <div id="metric-region">${metricCards(data, state)}</div>
        <div class="grid cols-3">
          <div class="chart-panel"><canvas id="dash-yoy"></canvas></div>
          <div class="chart-panel"><canvas id="dash-seasonal"></canvas></div>
          <div class="chart-panel"><canvas id="dash-hourly"></canvas></div>
        </div>
      </div>
    </section>
  `;

  document.getElementById("city-select").addEventListener("change", (event) => setState({ city: event.target.value }));
  document.getElementById("year-slider").addEventListener("input", (event) => setState({ year: Number(event.target.value) }));
  document.addEventListener("city-change", (event) => setState({ city: event.detail }), { once: true });
  renderMap(data, state);

  const yoy = yoyFor(data, state.city, state.year);
  makeChart("dash-yoy", {
    type: "line",
    data: {
      labels: yoy.map((row) => row.year),
      datasets: [{ label: `${state.city} AQI`, data: yoy.map((row) => row.aqi), borderColor: "#00ff88", backgroundColor: "rgba(0,255,136,.12)", tension: 0.35, fill: true }]
    },
    options: chartOptions("Year-over-Year AQI", "Avg AQI")
  });

  makeChart("dash-seasonal", {
    type: "bar",
    data: {
      labels: monthLabels,
      datasets: [{ label: "PM2.5", data: seasonalMonthly(data, state.city, state.year), backgroundColor: "#00b4d8" }]
    },
    options: chartOptions("Seasonal PM2.5 Variation", "PM2.5")
  });

  makeChart("dash-hourly", {
    type: "line",
    data: {
      labels: Array.from({ length: 24 }, (_, hour) => `${hour}:00`),
      datasets: [{ label: "PM2.5", data: hourlySeries(data, state.city), borderColor: "#8b5cf6", backgroundColor: "rgba(139,92,246,.14)", tension: 0.4, fill: true }]
    },
    options: chartOptions("24h Pollution Profile", "PM2.5")
  });
}
