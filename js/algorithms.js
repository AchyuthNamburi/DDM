const algorithms = [
  { name: "LSTM", domain: "Energy Forecasting", color: "#00ff88", problem: "Forecast renewable demand and load under temporal uncertainty.", steps: ["Collect time-series sensor data", "Window observations", "Train recurrent memory cells", "Forecast demand peaks"], flow: ["Sensors", "Sequences", "LSTM", "Forecast"] },
  { name: "Genetic Algorithm", domain: "Carbon Optimization", color: "#00b4d8", problem: "Search a large policy space for lower-emission operating plans.", steps: ["Encode candidate policies", "Score carbon fitness", "Select and cross over", "Mutate for diversity"], flow: ["Population", "Fitness", "Crossover", "Best plan"] },
  { name: "Random Forest", domain: "ESG Scoring", color: "#f59e0b", problem: "Rank sustainability performance from noisy, mixed feature sets.", steps: ["Sample records", "Train decision trees", "Aggregate votes", "Explain feature influence"], flow: ["Features", "Trees", "Votes", "Score"] },
  { name: "Deep RL", domain: "Water Systems", color: "#22d3ee", problem: "Learn control actions that balance water supply, quality, and cost.", steps: ["Observe system state", "Choose action", "Receive reward", "Improve policy"], flow: ["State", "Action", "Reward", "Policy"] },
  { name: "GNN", domain: "Waste Flow", color: "#8b5cf6", problem: "Model infrastructure as connected nodes and edges.", steps: ["Build graph", "Pass messages", "Embed nodes", "Detect bottlenecks"], flow: ["Network", "Messages", "Embeddings", "Routes"] },
  { name: "Bayesian Optimization", domain: "Land Use", color: "#d97706", problem: "Optimize expensive planning experiments with few evaluations.", steps: ["Fit surrogate model", "Estimate uncertainty", "Select next experiment", "Update posterior"], flow: ["Prior", "Surrogate", "Acquisition", "Optimum"] }
];

const amoso = [
  ["Sensor Data", "Live operating context from environmental and infrastructure sensors."],
  ["Drift Detection", "Detects when the data distribution changes and old assumptions become risky."],
  ["Candidate Actions", "Generates interventions that respect operational feasibility."],
  ["Pareto Optimization", "Balances competing goals such as AQI, energy, cost, and water stress."],
  ["Operator Feedback", "Human review adds constraints, priorities, and contextual judgment."],
  ["Learning Loop", "The system adapts as feedback and new observations arrive."]
];

function detail(algorithm = algorithms[0]) {
  return `
    <div class="algorithm-detail glass">
      <span class="section-kicker">${algorithm.domain}</span>
      <h3>${algorithm.name}</h3>
      <p>${algorithm.problem}</p>
      <div class="grid cols-2">
        <div>
          ${algorithm.steps.map((step, index) => `<p><b class="accent">${index + 1}.</b> ${step}</p>`).join("")}
        </div>
        <div class="flowchart">${algorithm.flow.map((step) => `<span>${step}</span>`).join("")}</div>
      </div>
    </div>
  `;
}

export function renderAlgorithms(app) {
  app.innerHTML = `
    <section class="page active">
      <div>
        <span class="section-kicker">Module 3</span>
        <h2>Algorithms + AMOSO</h2>
        <p>Interactive algorithm cards and an adaptive AMOSO pipeline for sustainability decision intelligence.</p>
      </div>
      <div class="grid cols-3" id="algorithm-grid">
        ${algorithms.map((algorithm, index) => `
          <button class="algorithm-card ${index === 0 ? "active" : ""}" data-index="${index}">
            <span class="algorithm-icon" style="background:${algorithm.color}22;color:${algorithm.color}">${index + 1}</span>
            <h3>${algorithm.name}</h3>
            <p>${algorithm.domain}</p>
          </button>
        `).join("")}
      </div>
      <div id="algorithm-detail" style="margin-top:1rem">${detail()}</div>
      <div style="margin-top:1.5rem">
        <span class="section-kicker">AMOSO Pipeline</span>
        <div class="amoso-pipeline" id="amoso-pipeline" style="margin-top:.8rem">
          ${amoso.map(([name], index) => `<button class="amoso-node" data-index="${index}">${name}</button>`).join("")}
        </div>
        <div class="amoso-detail glass" id="amoso-detail" style="margin-top:1rem">
          <h3>${amoso[0][0]}</h3><p>${amoso[0][1]}</p>
        </div>
      </div>
      <div class="chart-panel" style="margin-top:1rem;min-height:auto">
        <table class="compare-table">
          <thead><tr><th>Method</th><th>Strength</th><th>AMOSO contrast</th></tr></thead>
          <tbody>
            ${algorithms.map((a) => `<tr><td>${a.name}</td><td>${a.domain}</td><td>AMOSO adds drift awareness, Pareto trade-offs, and operator feedback.</td></tr>`).join("")}
          </tbody>
        </table>
      </div>
    </section>
  `;

  document.querySelectorAll("#algorithm-grid button").forEach((button) => {
    button.addEventListener("click", () => {
      document.querySelectorAll("#algorithm-grid button").forEach((item) => item.classList.remove("active"));
      button.classList.add("active");
      document.getElementById("algorithm-detail").innerHTML = detail(algorithms[Number(button.dataset.index)]);
    });
  });
  document.querySelectorAll("#amoso-pipeline button").forEach((button) => {
    button.addEventListener("click", () => {
      const [name, text] = amoso[Number(button.dataset.index)];
      document.getElementById("amoso-detail").innerHTML = `<h3>${name}</h3><p>${text}</p>`;
    });
  });
}
