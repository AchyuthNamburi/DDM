import { hourlySeries, pollutantSeries, yoyFor } from "./data.js";
import { createPdfViewer } from "./theory.js";

const palette = ["#ff6b35", "#00ff88", "#00b4d8", "#8b5cf6", "#f59e0b", "#22d3ee"];

function options(title, stacked = false) {
  return {
    responsive: true,
    maintainAspectRatio: false,
    indexAxis: title.includes("Severity") ? "y" : "x",
    plugins: { legend: { labels: { color: "#dbeafe" } }, title: { display: true, text: title, color: "#eef6ff" } },
    scales: {
      x: { stacked, ticks: { color: "#9fb0c7" }, grid: { color: "rgba(148,163,184,.12)" } },
      y: { stacked, ticks: { color: "#9fb0c7" }, grid: { color: "rgba(148,163,184,.12)" } }
    }
  };
}

function heatmap(data) {
  const cities = data.severity.slice(0, 10).map((row) => row.city);
  const max = Math.max(...data.seasonal.map((row) => row.pm25));
  const cells = [`<div class="heat-label"></div>${Array.from({ length: 12 }, (_, i) => `<div class="heat-label">${i + 1}</div>`).join("")}`];
  cities.forEach((city) => {
    cells.push(`<div class="heat-label">${city}</div>`);
    for (let month = 1; month <= 12; month++) {
      const matches = data.seasonal.filter((row) => row.city === city && row.month === month);
      const value = matches.length ? matches.reduce((sum, row) => sum + row.pm25, 0) / matches.length : 0;
      const intensity = value / max;
      cells.push(`<div class="heat-cell" title="${city} month ${month}: ${value.toFixed(1)}" style="background:rgba(255,107,53,${Math.max(0.1, intensity)})">${value ? value.toFixed(0) : ""}</div>`);
    }
  });
  return `<div class="chart-panel"><span>Seasonal PM2.5 Heatmap</span><div class="heatmap" style="margin-top:1rem">${cells.join("")}</div></div>`;
}

export function renderHadoop(app, data, state, setState, makeChart) {
  app.innerHTML = `
    <section class="page active">
      <div>
        <span class="section-kicker">Module 2</span>
        <h2>Hadoop Analysis Split Screen</h2>
        <p>All charts use the five Hadoop MapReduce TSV outputs directly. Lab2 is embedded on the right for report context.</p>
      </div>
      <div class="hadoop-layout">
        <div class="grid">
          <div class="pipeline">
            ${["Raw Data", "Preprocessing", "HDFS", "MapReduce", "Output TSV"].map((node) => `<div class="pipeline-node">${node}</div>`).join("")}
          </div>
          <div class="grid cols-3">
            ${[
              ["Ahmedabad leads severity", "193.7 score with 47.8% Severe days."],
              ["Delhi night peak", "Midnight PM2.5 is the highest observed hourly point."],
              ["PM10 and PM2.5 dominate", "Severe-day pollutant load is particulate-driven."],
              ["Monsoon washout", "Rainfall months cut particulate concentration sharply."],
              ["YoY improvement", "Major cities improve from 2015 to 2020, but many remain unhealthy."]
            ].map(([title, text]) => `<article class="insight-card" title="${text}"><span>Insight</span><strong>${title}</strong><p>${text}</p></article>`).join("")}
          </div>
          <div class="grid cols-2">
            <div class="chart-panel"><canvas id="sev-chart"></canvas></div>
            ${heatmap(data)}
            <div class="chart-panel"><canvas id="hour-chart"></canvas></div>
            <div class="chart-panel"><canvas id="pollutant-chart"></canvas></div>
            <div class="chart-panel"><canvas id="yoy-chart"></canvas></div>
          </div>
        </div>
        <div id="hadoop-pdf"></div>
      </div>
    </section>
  `;

  const severity = data.severity.slice().sort((a, b) => a.severityScore - b.severityScore);
  makeChart("sev-chart", {
    type: "bar",
    data: { labels: severity.map((row) => row.city), datasets: [{ label: "Severity score", data: severity.map((row) => row.severityScore), backgroundColor: severity.map((row) => row.severityScore > 80 ? "#ff6b35" : "#00b4d8") }] },
    options: options("City Severity Ranking")
  });

  const hourlyCities = ["Delhi", "Ahmedabad", "Patna", "Bengaluru", "Aizawl"];
  makeChart("hour-chart", {
    type: "line",
    data: {
      labels: Array.from({ length: 24 }, (_, h) => h),
      datasets: hourlyCities.map((city, i) => ({ label: city, data: hourlySeries(data, city), borderColor: palette[i], tension: 0.35 }))
    },
    options: options("Hourly Pollution Curves")
  });

  const pollutants = pollutantSeries(data, state.city);
  makeChart("pollutant-chart", {
    type: "bar",
    data: { labels: pollutants.map((row) => row.pollutant), datasets: [{ label: `${state.city} severe-day average`, data: pollutants.map((row) => row.average), backgroundColor: palette }] },
    options: options("Pollutant Contributions")
  });

  const yoyCities = ["Delhi", "Patna", "Chennai", "Hyderabad", "Bengaluru", "Lucknow"];
  makeChart("yoy-chart", {
    type: "line",
    data: {
      labels: [2015, 2016, 2017, 2018, 2019, 2020],
      datasets: yoyCities.map((city, i) => {
        const points = new Map(yoyFor(data, city).map((row) => [row.year, row.aqi]));
        return { label: city, data: [2015, 2016, 2017, 2018, 2019, 2020].map((year) => points.get(year) ?? null), borderColor: palette[i], tension: 0.28 };
      })
    },
    options: options("Year-over-Year Improvement")
  });

  createPdfViewer(document.getElementById("hadoop-pdf"), "lab2");
}
