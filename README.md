# africa-preterm-births-nmr

Interactive **paired dumbbell chart** of African countries' **preterm birth rates** and **neonatal mortality rates** in 2010 vs 2020, built on the Ohuma et al. *Lancet* 2023 estimates and UN IGME data.

**Live chart:** https://bk-advisors.github.io/africa-preterm-births-nmr/

## The story in one sentence

Between 2010 and 2020 not a single African country measurably reduced its preterm birth rate — yet 614,000 more babies were born too early each year as fertility outpaced progress. Neonatal mortality has fallen across 49 of 54 countries, but only 9 meet the SDG 3.2 target of ≤12 deaths per 1,000 livebirths.

## Outputs

| Asset | Purpose | Path |
|-------|---------|------|
| Interactive HTML | GitHub Pages landing page (ggiraph tooltips) | [index.html](index.html) |
| Portrait PNG (4:5) | LinkedIn image post (3000×3750 @ 300 dpi) | [output/africa-preterm-nmr.png](output/africa-preterm-nmr.png) |
| Landscape PNG (1.91:1) | LinkedIn link share (4200×2200 @ 300 dpi) | [output/africa-preterm-nmr-wide.png](output/africa-preterm-nmr-wide.png) |
| Plain-English explainer | Morgan Housel–style write-up of the source paper for a lay reader | [narrative/preterm-births-explainer.docx](narrative/preterm-births-explainer.docx) |

## Source paper

Ohuma EO, Moller A-B, Bradley E, et al. **National, regional, and global estimates of preterm birth in 2020, with trends from 2010: a systematic analysis.** *The Lancet* 2023; 402: 1261–71. [Lancet article](https://www.thelancet.com/journals/lancet/article/PIIS0140-6736(23)00878-4/fulltext)

A PDF of the paper is included in [`source paper/`](source%20paper/) for offline reference.

## Data

| Variable | Source | Notes |
|----------|--------|-------|
| `ptb_rate_2010/2020`, `ptb_count_2010/2020`, credible intervals | [WHO/Ohuma 2023 country estimates CSV](https://github.com/WorldHealthOrganization/mca-pretermbirths-analysis) (`PTBcountryEstimates …Estimates_1.csv`) | Authoritative deposit accompanying the Lancet paper |
| `nmr_2010/2020`, uncertainty | WHO GHO indicator **WHOSIS_000003** (UN IGME 2024 round) | per 1,000 livebirths, 0–27 days |
| `country`, ISO-3 codes | WHO GHO `DIMENSION/COUNTRY` | Long-name overrides applied for chart legibility |

`R/prep_africa_preterm_nmr.R` filters to the 54 African countries (UN definition — includes North Africa, which sits in WHO's EMR region) and joins everything into [`data/africa_preterm_nmr.csv`](data/africa_preterm_nmr.csv).

Raw inputs (`data/who_*_raw.json`, `data/who_ptb_*.csv`) are gitignored — refresh with the curl commands in the prep script header.

## Repo layout

```
interactive-africa-preterm-nmr.qmd   Quarto source for the interactive chart
index.html                           Rendered self-contained output (served by Pages)
_quarto.yml                          Quarto project config
data/
  africa_preterm_nmr.csv             Cleaned joined dataset (54 countries)
  who_ptb_country_estimates.csv      Raw — WHO/Ohuma 2023 deposit (gitignored)
  who_nmr_raw.json                   Raw — WHO GHO NMR (gitignored)
  who_countries_raw.json             Raw — country dimension (gitignored)
R/
  theme_bka.R                        BKA-branded ggplot2 theme
  prep_africa_preterm_nmr.R          Raw → africa_preterm_nmr.csv
  africa-preterm-nmr-linkedin.R      Static PNG exports (portrait + landscape)
  audit_figures.R                    Verifies headline numbers against CSV
  validate_sources.R                 Re-pulls WHO API and checks for drift
output/                              Publication-ready PNGs
narrative/
  preterm-births-explainer.md        Plain-English Lancet paper explainer (source)
  preterm-births-explainer.docx      Same, rendered to Word
source paper/                        PDF of the Ohuma 2023 paper
```

## Build

```bash
# 1. Refresh raw inputs (only when WHO releases a new vintage)
curl -fsSL "https://raw.githubusercontent.com/WorldHealthOrganization/mca-pretermbirths-analysis/main/Quick%20Access%20Inputs%20and%20Outputs%20-%20Preterm/PTBcountryEstimates%20-%20pCCFullModelP_dataType1DQC1_16000_Estimates_1.csv" -o data/who_ptb_country_estimates.csv
curl -fsSL "https://ghoapi.azureedge.net/api/WHOSIS_000003" -o data/who_nmr_raw.json
curl -fsSL "https://ghoapi.azureedge.net/api/DIMENSION/COUNTRY/DimensionValues" -o data/who_countries_raw.json

# 2. Build the clean CSV
Rscript R/prep_africa_preterm_nmr.R

# 3. Audit headline claims
Rscript R/audit_figures.R

# 4. Cross-check against live WHO API
Rscript R/validate_sources.R

# 5. Static PNG exports
Rscript R/africa-preterm-nmr-linkedin.R

# 6. Interactive HTML
quarto render interactive-africa-preterm-nmr.qmd

# 7. Rebuild the Word doc explainer (optional)
pandoc narrative/preterm-births-explainer.md -o narrative/preterm-births-explainer.docx
```

## Chart conventions

- **Layout:** two side-by-side dumbbell panels (preterm birth rate left, neonatal mortality right) sharing the same Y-axis country order, sorted descending by 2020 PTB rate.
- **Dot colors:** grey `#B0B0B0` = 2010 ("the past"); navy `#242852` = 2020 ("today").
- **Connector colors:** lime `#83BD00` if improving, amber `#F8A623` if worsening, light grey `#D9D9D9` if within ±0.2 percentage points (PTB) or ±1 death (NMR) — i.e., no measurable change.
- **NMR reference line:** vertical dashed lime line at 12 — the SDG 3.2 target.
- **BKA palette:** navy `#242852` (titles/2020), amber `#F8A623` (brand stripe), lime `#83BD00` (improving / SDG target).

## Deployment

- GitHub Pages serves from `main` branch root (`/`).
- After pushing to `main`, Pages redeploys automatically (1–2 min).
- The qmd's YAML sets `output-file: index.html` so Pages serves it as the landing page.
- `.nojekyll` prevents Jekyll from processing the site.

## Requirements

R packages: `ggplot2`, `dplyr`, `tidyr`, `patchwork`, `ggiraph`, `scales`, `jsonlite`. Quarto CLI for HTML rendering. Pandoc (bundled with Quarto) for the Word doc explainer.
