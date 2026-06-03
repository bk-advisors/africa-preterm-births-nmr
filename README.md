# africa-preterm-births-nmr

D3 v7 scrolly-tell on African countries' preterm birth and neonatal mortality trajectories from **2010 to 2020**. A retrospective companion to [`africa-mmr-2030`](https://bk-advisors.github.io/africa-mmr-2030/): same narrative engine, same BKA brand palette, same Tufte/Few/Cairo principles, new story.

**Live chart:** https://bk-advisors.github.io/africa-preterm-births-nmr/

## The headline

Between 2010 and 2020, **not a single one of Africa's 54 countries measurably reduced its preterm birth rate**. Yet roughly **614,000 more babies were born too early each year** as fertility outpaced progress. Neonatal mortality improved in 49 of 54 countries, but only 9 meet the SDG 3.2 target (≤12 deaths per 1,000 livebirths).

## Scenes

| # | Scene | Visual |
|---|---|---|
| 0 | `lostDecadeIntro` | Faded Africa basemap with a verbatim Lancet 2023 quote overlaid; opening narration on the right |
| 1 | `baselineChoropleth` | Treemap of African countries sized by 2020 preterm count, coloured by rate, HIC reference marked on the legend |
| 2 | `topByPtb` | Slope chart of all 54 African countries' preterm rate 2010 vs 2020, HIC reference dashed line at 8% |
| 3 | `trendSmallMultiples` | Heatmap of 54 countries by 11 years (2010 to 2020); horizontal stripes show the rate barely moved |
| 4 | `fertilityParadox` | Twin time-series panels: rate (flat) vs count (growing). **Mode-switch**: PTB / NMR / count |
| 5 | `ptbVsNmr` | Connected scatter: each country plotted at 2010 and 2020, joined by an arrow, in PTB by NMR space |
| 6 | `excessBabies` | Waffle chart of 2020 preterm births (1 square = 5K), navy = HIC-baseline share, red = excess; sub-region breakdown bar beneath |
| 7 | `finalText` | Five takeaways and a verbatim closing quote from the paper over a faded basemap |

## URL parameters

- `?country=NGA`: opens at the scatter (scene 5) with the named country in focus.
- `?step=N`: jump to any scene 0-7.

## Data

- **Preterm birth estimates:** [Ohuma et al., *Lancet* 2023](https://www.thelancet.com/journals/lancet/article/PIIS0140-6736(23)00878-4/fulltext), country-level deposit at [github.com/WorldHealthOrganization/mca-pretermbirths-analysis](https://github.com/WorldHealthOrganization/mca-pretermbirths-analysis). The PDF is included in [`source paper/`](source%20paper/).
- **Neonatal mortality estimates:** WHO GHO indicator `WHOSIS_000003` (UN IGME).
- **Africa scope:** UN-defined 54 sovereign states. (WHO's AFR region excludes North Africa; we whitelist by ISO-3.)
- **High-income reference rate:** 8%, the approximate average preterm rate across high-income countries in the Lancet paper. Used as the visual anchor on every scene.

## Repo layout

```
index.html                                D3 narrative shell (header, stepper, callout, mode-switch)
css/style.css                             BKA brand palette + scrolly-tell layout
js/
  main.js                                 Scene controller, state, AbortController-per-scene
  helpers.js                              Section narration, callout, PTB/NMR color scales
  scenes/
    lostDecadeIntro.js                    Scene 0
    baselineChoropleth.js                 Scene 1
    topByPtb.js                           Scene 2
    trendSmallMultiples.js                Scene 3
    fertilityParadox.js                   Scene 4 (mode-switchable)
    ptbVsNmr.js                           Scene 5
    excessBabies.js                       Scene 6
    finalText.js                          Scene 7
data/
  countries.js                            ES module: 54 African countries, summary fields
  ptb_series.js                           ES module: year-by-year PTB rates 2010-2020
  africa_countries.geojson                Basemap (Mercator-suited)
  africa_preterm_nmr.csv                  Clean joined CSV (for R/audit + downstream)
  who_ptb_country_estimates.csv           Authoritative WHO deposit (committed, ~300 KB)
  _build_data.py                          Builds countries.js + ptb_series.js from the CSVs
R/
  prep_africa_preterm_nmr.R               Raw WHO JSON/CSV → africa_preterm_nmr.csv
  audit_figures.R                         Verifies headline claims against the CSV
  validate_sources.R                      Re-pulls WHO API and checks for drift
  theme_bka.R                             BKA-branded ggplot2 theme (kept for downstream PNG exports)
narrative/
  preterm-births-explainer.md             Morgan Housel-style plain-English Lancet paper explainer
  preterm-births-explainer.docx           Same, rendered to Word
source paper/                             PDF of the Ohuma 2023 paper
```

## Build / refresh data

```bash
# 1. Refresh authoritative inputs (when WHO publishes a new vintage)
curl -fsSL "https://raw.githubusercontent.com/WorldHealthOrganization/mca-pretermbirths-analysis/main/Quick%20Access%20Inputs%20and%20Outputs%20-%20Preterm/PTBcountryEstimates%20-%20pCCFullModelP_dataType1DQC1_16000_Estimates_1.csv" -o data/who_ptb_country_estimates.csv
curl -fsSL "https://ghoapi.azureedge.net/api/WHOSIS_000003" -o data/who_nmr_raw.json
curl -fsSL "https://ghoapi.azureedge.net/api/DIMENSION/COUNTRY/DimensionValues" -o data/who_countries_raw.json

# 2. Build the joined CSV
Rscript R/prep_africa_preterm_nmr.R

# 3. Audit headline numbers
Rscript R/audit_figures.R

# 4. Rebuild the ES module dataset for the D3 viz
python data/_build_data.py
```

## Local dev

```bash
python -m http.server 8000
# then open http://localhost:8000/
```

Keyboard nav: ←/→ navigate scenes; 1/2/3 swap the active mode on the paradox scene.

## Palette

BKA brand. Matches the existing `africa-mmr` and `africa-mmr-2030` pieces so they read as a series.

- `#242852` BKA navy (titles, "2010", baseline)
- `#F8A623` BKA amber (high-income reference, SDG target line)
- `#005CB9` BKA blue (improving / on-track)
- `#BC4749` brick red (off-track, "2020", urgency)

## Citation

> Ohuma EO, Moller A-B, Bradley E, et al. **National, regional, and global estimates of preterm birth in 2020, with trends from 2010: a systematic analysis.** *The Lancet* 2023; 402: 1261–71.
>
> UN IGME / WHO Global Health Observatory, indicator `WHOSIS_000003` (neonatal mortality rate).
