const TSV_FILES = {
  severity: "job1_city_aqi_severity.tsv",
  seasonal: "job2_seasonal_trends.tsv",
  pollutant: "job3_pollutant_contribution.tsv",
  hourly: "job4_hourly_peaks.tsv",
  yoy: "job5_yoy_trends.tsv"
};

export const PDFS = {
  theory1: { id: "theory1", title: "Theory 1: Distributed Data Systems", pages: 28, file: "pdfs/theory1.pdf" },
  theory2: { id: "theory2", title: "Theory 2: Algorithms & AMOSO", pages: 26, file: "pdfs/theory2.pdf" },
  lab1: { id: "lab1", title: "Lab 1: Global Sustainable Energy", pages: 26, file: "pdfs/lab1.pdf" },
  lab2: { id: "lab2", title: "Lab 2: Hadoop Air Quality", pages: 19, file: "pdfs/lab2.pdf" }
};

export const CITY_COORDS = {
  Ahmedabad: [23.0225, 72.5714],
  Aizawl: [23.7271, 92.7176],
  Amaravati: [16.5062, 80.6480],
  Amritsar: [31.6340, 74.8723],
  Bengaluru: [12.9716, 77.5946],
  Bhopal: [23.2599, 77.4126],
  Brajrajnagar: [21.8167, 83.9167],
  Chandigarh: [30.7333, 76.7794],
  Chennai: [13.0827, 80.2707],
  Coimbatore: [11.0168, 76.9558],
  Delhi: [28.6139, 77.2090],
  Ernakulam: [9.9816, 76.2999],
  Gurugram: [28.4595, 77.0266],
  Guwahati: [26.1445, 91.7362],
  Hyderabad: [17.3850, 78.4867],
  Jaipur: [26.9124, 75.7873],
  Jorapokhar: [23.7000, 86.4120],
  Kochi: [9.9312, 76.2673],
  Kolkata: [22.5726, 88.3639],
  Lucknow: [26.8467, 80.9462],
  Mumbai: [19.0760, 72.8777],
  Patna: [25.5941, 85.1376],
  Shillong: [25.5788, 91.8933],
  Talcher: [20.9501, 85.2168],
  Thiruvananthapuram: [8.5241, 76.9366],
  Visakhapatnam: [17.6868, 83.2185]
};

const monthSeason = {
  1: "Winter", 2: "Winter", 3: "Summer", 4: "Summer", 5: "Summer",
  6: "Monsoon", 7: "Monsoon", 8: "Monsoon", 9: "Monsoon",
  10: "Post-Monsoon", 11: "Post-Monsoon", 12: "Winter"
};

function rows(text) {
  return text.trim().split(/\r?\n/).filter(Boolean).map((line) => line.split("\t"));
}

async function fetchText(file) {
  const response = await fetch(file);
  if (!response.ok) throw new Error(`Could not load ${file}`);
  return response.text();
}

function parseSeverity(text) {
  const buckets = ["Good", "Satisfactory", "Moderate", "Poor", "Very Poor", "Severe"];
  return rows(text).map(([city, totalDays, bucketText, severityScore]) => {
    const bucketValues = bucketText.split("|").map(Number);
    return {
      city,
      totalDays: Number(totalDays),
      buckets: Object.fromEntries(buckets.map((bucket, index) => [bucket, bucketValues[index] ?? 0])),
      bucketValues,
      severityScore: Number(severityScore)
    };
  });
}

function parseSeasonal(text) {
  return rows(text).map(([city, year, month, pm25, sampleCount]) => ({
    city,
    year: Number(year),
    month: Number(month),
    season: monthSeason[Number(month)],
    pm25: Number(pm25),
    sampleCount: Number(sampleCount)
  }));
}

function parsePollutant(text) {
  return rows(text).map(([city, pollutant, average, sampleCount]) => ({
    city,
    pollutant,
    average: Number(average),
    sampleCount: Number(sampleCount)
  }));
}

function parseHourly(text) {
  return rows(text).map(([city, hour, pm25, sampleCount]) => ({
    city,
    hour: Number(hour),
    pm25: Number(pm25),
    sampleCount: Number(sampleCount)
  }));
}

function parseYoy(text) {
  return rows(text).map(([city, year, aqi, days]) => ({
    city,
    year: Number(year),
    aqi: Number(aqi),
    days: Number(days)
  }));
}

let cache;

export async function loadData() {
  if (cache) return cache;
  const raw = Object.fromEntries(await Promise.all(
    Object.entries(TSV_FILES).map(async ([key, file]) => [key, await fetchText(file)])
  ));

  const severity = parseSeverity(raw.severity).sort((a, b) => b.severityScore - a.severityScore);
  const seasonal = parseSeasonal(raw.seasonal);
  const pollutant = parsePollutant(raw.pollutant);
  const hourly = parseHourly(raw.hourly);
  const yoy = parseYoy(raw.yoy);
  const cities = severity.map((row) => row.city).sort((a, b) => a.localeCompare(b));
  const years = [...new Set(yoy.map((row) => row.year))].sort();

  cache = {
    raw,
    severity,
    seasonal,
    pollutant,
    hourly,
    yoy,
    cities,
    years,
    source: "Five Hadoop MapReduce TSV result files loaded directly from the project root."
  };
  return cache;
}

export function severityFor(data, city) {
  return data.severity.find((row) => row.city === city) ?? data.severity[0];
}

export function yoyFor(data, city, yearLimit = 2020) {
  return data.yoy.filter((row) => row.city === city && row.year <= Number(yearLimit)).sort((a, b) => a.year - b.year);
}

export function currentAqi(data, city, yearLimit = 2020) {
  const series = yoyFor(data, city, yearLimit);
  return series.at(-1)?.aqi ?? severityFor(data, city).severityScore;
}

export function derivedMetrics(data, city, yearLimit = 2020) {
  const sev = severityFor(data, city);
  const aqi = currentAqi(data, city, yearLimit);
  const pollutedShare = sev.buckets.Poor + sev.buckets["Very Poor"] + sev.buckets.Severe;
  return {
    aqi,
    co2: Math.max(0.8, 1.1 + aqi / 120 + pollutedShare / 60),
    energy: Math.max(40, 72 + pollutedShare * 1.8 + aqi / 7),
    water: Math.max(18, 82 - pollutedShare * 0.7 - aqi / 12),
    pollutedShare
  };
}

export function seasonalMonthly(data, city, yearLimit = 2020) {
  const grouped = new Map();
  data.seasonal.filter((row) => row.city === city && row.year <= Number(yearLimit)).forEach((row) => {
    const item = grouped.get(row.month) ?? { total: 0, count: 0 };
    item.total += row.pm25 * row.sampleCount;
    item.count += row.sampleCount;
    grouped.set(row.month, item);
  });
  return Array.from({ length: 12 }, (_, index) => {
    const month = index + 1;
    const item = grouped.get(month);
    return item ? Number((item.total / item.count).toFixed(2)) : null;
  });
}

export function hourlySeries(data, city) {
  const map = new Map(data.hourly.filter((row) => row.city === city).map((row) => [row.hour, row.pm25]));
  return Array.from({ length: 24 }, (_, hour) => map.get(hour) ?? null);
}

export function pollutantSeries(data, city) {
  const order = ["PM10", "PM2.5", "NO2", "SO2", "O3", "CO", "Benzene"];
  return data.pollutant
    .filter((row) => row.city === city && order.includes(row.pollutant))
    .sort((a, b) => order.indexOf(a.pollutant) - order.indexOf(b.pollutant));
}

export function yoyChange(data, city) {
  const series = yoyFor(data, city);
  if (series.length < 2) return null;
  const first = series[0];
  const last = series.at(-1);
  return Number((((last.aqi - first.aqi) / first.aqi) * 100).toFixed(1));
}
