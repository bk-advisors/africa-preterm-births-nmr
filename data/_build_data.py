"""Build data/countries.js and data/ptb_series.js from authoritative WHO inputs.

Inputs (refresh with curl):
  who_ptb_country_estimates.csv  -- WHO deposit of Ohuma 2023 Lancet estimates
                                    github.com/WorldHealthOrganization/mca-pretermbirths-analysis
  africa_preterm_nmr.csv         -- joined CSV from R/prep_africa_preterm_nmr.R

Outputs (ES modules consumed by js/main.js):
  countries.js   -- one record per African country with summary fields
  ptb_series.js  -- year-by-year preterm birth rate trajectories 2010-2020
"""
import csv
import json
from pathlib import Path

HERE = Path(__file__).parent

AFRICA_ISO3 = {
    "DZA", "EGY", "LBY", "MAR", "SDN", "TUN", "ESH",
    "BEN", "BFA", "CPV", "CIV", "GMB", "GHA", "GIN", "GNB", "LBR", "MLI",
    "MRT", "NER", "NGA", "SEN", "SLE", "TGO",
    "AGO", "CMR", "CAF", "TCD", "COG", "COD", "GNQ", "GAB", "STP",
    "BDI", "COM", "DJI", "ERI", "ETH", "KEN", "MDG", "MWI", "MUS", "MOZ",
    "RWA", "SYC", "SOM", "SSD", "TZA", "UGA", "ZMB", "ZWE",
    "BWA", "SWZ", "LSO", "NAM", "ZAF",
}


def build_series():
    out = []
    with open(HERE / "who_ptb_country_estimates.csv", newline="", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            if row["ISO"] in AFRICA_ISO3:
                try:
                    out.append({
                        "iso3": row["ISO"],
                        "year": int(row["year"]),
                        "rate": round(float(row["est"]), 2),
                        "lo":   round(float(row["estL"]), 2),
                        "hi":   round(float(row["estU"]), 2),
                    })
                except (ValueError, KeyError):
                    pass
    return out


def build_countries():
    out = []
    with open(HERE / "africa_preterm_nmr.csv", newline="", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            out.append({
                "iso3": row["country_code"],
                "name": row["country"],
                "subregion": row["subregion"],
                "ptb_rate_2010":    float(row["ptb_rate_2010"]),
                "ptb_rate_2020":    float(row["ptb_rate_2020"]),
                "ptb_count_2010":   int(float(row["ptb_count_2010"])),
                "ptb_count_2020":   int(float(row["ptb_count_2020"])),
                "livebirths_2020":  int(float(row["livebirths_2020"])),
                "nmr_2010":         float(row["nmr_2010"]),
                "nmr_2020":         float(row["nmr_2020"]),
                "ptb_change":       round(float(row["ptb_rate_change"]), 2),
                "nmr_change":       round(float(row["nmr_change"]), 1),
                "meets_sdg_nmr_2020": row["meets_sdg_nmr_2020"] == "TRUE",
                "ptb_direction":    row["ptb_direction"],
                "nmr_direction":    row["nmr_direction"],
            })
    return out


def main():
    countries = build_countries()
    series = build_series()

    with open(HERE / "countries.js", "w", encoding="utf-8") as f:
        f.write("// Africa preterm births & NMR — 54-country dataset.\n")
        f.write("// Source: PTB from Ohuma et al. (Lancet 2023) via WHO deposit\n")
        f.write("// (github.com/WorldHealthOrganization/mca-pretermbirths-analysis).\n")
        f.write("// NMR from UN IGME via WHO GHO indicator WHOSIS_000003.\n")
        f.write("// Built by data/_build_data.py.\n\n")
        f.write("export const countries = ")
        json.dump(countries, f, ensure_ascii=False)
        f.write(";\n")

    with open(HERE / "ptb_series.js", "w", encoding="utf-8") as f:
        f.write("// Year-by-year preterm birth rate trajectories 2010-2020.\n")
        f.write("// Source: Ohuma et al. (Lancet 2023) full country estimates.\n\n")
        f.write("export const ptbSeries = ")
        json.dump(series, f)
        f.write(";\n")

    print(f"countries.js: {len(countries)} countries")
    print(f"ptb_series.js: {len(series)} country-year rows")


if __name__ == "__main__":
    main()
