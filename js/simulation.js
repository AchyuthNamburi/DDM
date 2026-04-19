import { derivedMetrics, severityFor, yoyChange } from "./data.js";

function controls(state, data) {
  return `
    <aside class="control-panel">
      <div class="field">
        <label for="sim-city">City context</label>
        <select id="sim-city">${data.cities.map((city) => `<option value="${city}" ${city === state.city ? "selected" : ""}>${city}</option>`).join("")}</select>
      </div>
      ${[
        ["traffic", "Traffic Level", 62],
        ["industry", "Industrial Activity", 58],
        ["policy", "Green Policy Strength", 48]
      ].map(([id, label, value]) => `
        <div class="field" style="margin-top:1rem">
          <label for="${id}">${label}: <b data-value="${id}">${value}</b>%</label>
          <input id="${id}" type="range" min="0" max="100" value="${value}">
        </div>
      `).join("")}
    </aside>
  `;
}

function compute(data, state) {
  const metrics = derivedMetrics(data, state.city, state.year);
  const traffic = Number(document.getElementById("traffic")?.value ?? 62);
  const industry = Number(document.getElementById("industry")?.value ?? 58);
  const policy = Number(document.getElementById("policy")?.value ?? 48);
  const sev = severityFor(data, state.city).severityScore;
  const sensitivity = 0.38 + Math.min(sev, 140) / 280;
  const pressure = (traffic * 0.42 + industry * 0.48 - policy * 0.54) * sensitivity;
  const aqi = Math.max(0, metrics.aqi + pressure);
  const co2 = Math.max(-35, (traffic * 0.16 + industry * 0.24 - policy * 0.22) * sensitivity);
  return { aqi, co2, traffic, industry, policy };
}

function updateOutputs(data, state) {
  const result = compute(data, state);
  document.querySelectorAll("[data-value]").forEach((node) => {
    node.textContent = document.getElementById(node.dataset.value).value;
  });
  const aqiPct = Math.min(100, result.aqi / 4);
  const co2Pct = Math.min(100, Math.max(0, result.co2 + 50));
  document.getElementById("aqi-gauge").style.setProperty("--value", `${aqiPct}%`);
  document.getElementById("co2-gauge").style.setProperty("--value", `${co2Pct}%`);
  document.getElementById("aqi-output").textContent = result.aqi.toFixed(1);
  document.getElementById("co2-output").textContent = `${result.co2 >= 0 ? "+" : ""}${result.co2.toFixed(1)}%`;
}

export function renderSimulation(app, data, state, setState) {
  const trend = yoyChange(data, state.city);
  app.innerHTML = `
    <section class="page active">
      <div>
        <span class="section-kicker">Module 5</span>
        <h2>Simulation Mode</h2>
        <p>The formula starts from each city's real Job 1 severity and Job 5 AQI trend, then applies traffic, industry, and policy pressure.</p>
      </div>
      <div class="simulation-layout">
        ${controls(state, data)}
        <div class="grid">
          <div class="grid cols-3">
            <article class="metric-card"><span>Baseline city</span><strong>${state.city}</strong><small>Severity ${severityFor(data, state.city).severityScore}</small></article>
            <article class="metric-card"><span>YoY change</span><strong>${trend ?? "N/A"}%</strong><small>First observed year to 2020</small></article>
            <article class="metric-card"><span>Policy lever</span><strong>Live</strong><small>Move sliders for impact</small></article>
          </div>
          <div class="gauge-grid">
            <div class="gauge glass">
              <div class="gauge-ring" id="aqi-gauge"><strong id="aqi-output">0</strong></div>
              <p>Projected AQI impact</p>
            </div>
            <div class="gauge glass">
              <div class="gauge-ring" id="co2-gauge"><strong id="co2-output">0%</strong></div>
              <p>Projected CO2 change</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  `;

  document.getElementById("sim-city").addEventListener("change", (event) => setState({ city: event.target.value }));
  ["traffic", "industry", "policy"].forEach((id) => document.getElementById(id).addEventListener("input", () => updateOutputs(data, state)));
  updateOutputs(data, state);
}
