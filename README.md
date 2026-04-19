# Data-Driven Sustainability Intelligence Platform

Static GitHub Pages web app for a unified sustainability research experience:

- Interactive city dashboard with Leaflet and Chart.js
- Hadoop MapReduce analysis using the five real TSV result files
- Algorithm and AMOSO visual explanations
- PDF.js Theory Hub for `theory1.pdf`, `theory2.pdf`, `lab1.pdf`, and `lab2.pdf`
- Simulation mode based on selected-city Job 1 severity and Job 5 AQI trend

## Data Integrity

The five Hadoop outputs are included as TSV files at the project root and are loaded directly in the browser:

- `job1_city_aqi_severity.tsv`
- `job2_seasonal_trends.tsv`
- `job3_pollutant_contribution.tsv`
- `job4_hourly_peaks.tsv`
- `job5_yoy_trends.tsv`

The app parses these files for visualization only. The raw TSV files are not modified.

The four PDFs are embedded through PDF.js from the `pdfs/` directory. Their content is not modified.

## Local Preview

Because the app uses browser `fetch()` for TSV and PDF files, run it through a local web server:

```bash
python3 -m http.server 8080
```

Then open:

```text
http://localhost:8080
```

## GitHub Pages Deployment

1. Push this folder to a GitHub repository.
2. In GitHub, open repository Settings.
3. Go to Pages.
4. Set Source to `Deploy from a branch`.
5. Select the branch and root folder.
6. Save and wait for the Pages URL to become active.

No build step is required.

## File Structure

```text
.
├── index.html
├── css/
│   ├── index.css
│   ├── components.css
│   └── pages.css
├── js/
│   ├── app.js
│   ├── dashboard.js
│   ├── hadoop.js
│   ├── algorithms.js
│   ├── theory.js
│   ├── simulation.js
│   └── data.js
├── pdfs/
│   ├── theory1.pdf
│   ├── theory2.pdf
│   ├── lab1.pdf
│   └── lab2.pdf
└── job*_*.tsv
```
