# =============================================================================
# prep_africa_preterm_nmr.R
# Build data/africa_preterm_nmr.csv from authoritative WHO/UN inputs.
#
# Inputs (refresh — see commands below):
#   data/who_ptb_country_estimates.csv  -- Ohuma et al. 2023 country estimates,
#                                           deposited at
#                                           github.com/WorldHealthOrganization/
#                                           mca-pretermbirths-analysis
#   data/who_nmr_raw.json               -- WHO GHO indicator WHOSIS_000003
#                                           (UN IGME neonatal mortality estimates)
#   data/who_countries_raw.json         -- WHO COUNTRY dimension values (country names)
#
# Output: data/africa_preterm_nmr.csv (54 African countries x core PTB+NMR columns)
#
# Refresh commands:
#   curl -fsSL "https://raw.githubusercontent.com/WorldHealthOrganization/mca-pretermbirths-analysis/main/Quick%20Access%20Inputs%20and%20Outputs%20-%20Preterm/PTBcountryEstimates%20-%20pCCFullModelP_dataType1DQC1_16000_Estimates_1.csv" -o data/who_ptb_country_estimates.csv
#   curl -fsSL "https://ghoapi.azureedge.net/api/WHOSIS_000003" -o data/who_nmr_raw.json
#   curl -fsSL "https://ghoapi.azureedge.net/api/DIMENSION/COUNTRY/DimensionValues" -o data/who_countries_raw.json
# =============================================================================

suppressPackageStartupMessages({
  library(jsonlite)
  library(dplyr)
  library(tidyr)
})

# ---------------------------------------------------------------------------
# UN-defined Africa: 54 sovereign African states (+ Western Sahara)
# WHO AFR region excludes North Africa (which sits in EMR) — so we whitelist by ISO-3.
# ---------------------------------------------------------------------------
africa_iso3 <- c(
  # Northern Africa
  "DZA","EGY","LBY","MAR","SDN","TUN","ESH",
  # Western Africa
  "BEN","BFA","CPV","CIV","GMB","GHA","GIN","GNB","LBR","MLI","MRT",
  "NER","NGA","SEN","SLE","TGO",
  # Middle Africa
  "AGO","CMR","CAF","TCD","COG","COD","GNQ","GAB","STP",
  # Eastern Africa
  "BDI","COM","DJI","ERI","ETH","KEN","MDG","MWI","MUS","MOZ","RWA",
  "SYC","SOM","SSD","TZA","UGA","ZMB","ZWE",
  # Southern Africa
  "BWA","SWZ","LSO","NAM","ZAF"
)

# ---------------------------------------------------------------------------
# Sub-region map (UN M.49)
# ---------------------------------------------------------------------------
subregion_map <- tribble(
  ~country_code, ~subregion,
  "DZA","Northern Africa","EGY","Northern Africa","LBY","Northern Africa",
  "MAR","Northern Africa","SDN","Northern Africa","TUN","Northern Africa","ESH","Northern Africa",
  "BEN","Western Africa","BFA","Western Africa","CPV","Western Africa","CIV","Western Africa",
  "GMB","Western Africa","GHA","Western Africa","GIN","Western Africa","GNB","Western Africa",
  "LBR","Western Africa","MLI","Western Africa","MRT","Western Africa","NER","Western Africa",
  "NGA","Western Africa","SEN","Western Africa","SLE","Western Africa","TGO","Western Africa",
  "AGO","Middle Africa","CMR","Middle Africa","CAF","Middle Africa","TCD","Middle Africa",
  "COG","Middle Africa","COD","Middle Africa","GNQ","Middle Africa","GAB","Middle Africa","STP","Middle Africa",
  "BDI","Eastern Africa","COM","Eastern Africa","DJI","Eastern Africa","ERI","Eastern Africa",
  "ETH","Eastern Africa","KEN","Eastern Africa","MDG","Eastern Africa","MWI","Eastern Africa",
  "MUS","Eastern Africa","MOZ","Eastern Africa","RWA","Eastern Africa","SYC","Eastern Africa",
  "SOM","Eastern Africa","SSD","Eastern Africa","TZA","Eastern Africa","UGA","Eastern Africa",
  "ZMB","Eastern Africa","ZWE","Eastern Africa",
  "BWA","Southern Africa","SWZ","Southern Africa","LSO","Southern Africa","NAM","Southern Africa","ZAF","Southern Africa"
)

# ---------------------------------------------------------------------------
# 1. Preterm birth: rates (%) + absolute counts, 2010 & 2020
# ---------------------------------------------------------------------------
ptb_raw <- read.csv("data/who_ptb_country_estimates.csv", stringsAsFactors = FALSE)

ptb <- ptb_raw %>%
  as_tibble() %>%
  filter(ISO %in% africa_iso3, year %in% c(2010, 2020)) %>%
  select(country_code = ISO,
         year,
         ptb_rate = est,
         ptb_rate_low = estL,
         ptb_rate_high = estU,
         ptb_count = estN,
         ptb_count_low = estNL,
         ptb_count_high = estNU,
         livebirths = wpp_lb) %>%
  pivot_wider(names_from = year,
              values_from = c(ptb_rate, ptb_rate_low, ptb_rate_high,
                              ptb_count, ptb_count_low, ptb_count_high,
                              livebirths),
              names_glue = "{.value}_{year}")

# ---------------------------------------------------------------------------
# 2. Neonatal mortality rate (per 1,000 livebirths) — WHO GHO / UN IGME
# ---------------------------------------------------------------------------
nmr_raw <- jsonlite::fromJSON("data/who_nmr_raw.json", simplifyDataFrame = TRUE)$value

nmr <- nmr_raw %>%
  as_tibble() %>%
  filter(SpatialDimType == "COUNTRY",
         SpatialDim %in% africa_iso3,
         TimeDim %in% c(2010, 2020),
         (is.na(Dim1) | Dim1 == "SEX_BTSX")) %>%
  group_by(country_code = SpatialDim, year = TimeDim) %>%
  summarise(nmr      = mean(NumericValue, na.rm = TRUE),
            nmr_low  = mean(Low,          na.rm = TRUE),
            nmr_high = mean(High,         na.rm = TRUE),
            .groups = "drop") %>%
  pivot_wider(names_from = year,
              values_from = c(nmr, nmr_low, nmr_high),
              names_glue = "{.value}_{year}")

# ---------------------------------------------------------------------------
# 3. Country names from WHO COUNTRY dimension
# ---------------------------------------------------------------------------
countries <- jsonlite::fromJSON("data/who_countries_raw.json")$value %>%
  as_tibble() %>%
  transmute(country_code = Code, country = Title)

# Manual overrides for a couple of long names so the chart axis stays tidy
country_overrides <- c(
  "TZA" = "Tanzania",
  "COD" = "DR Congo",
  "CAF" = "Central African Rep.",
  "CIV" = "Côte d'Ivoire",
  "STP" = "São Tomé & Príncipe",
  "GNQ" = "Equatorial Guinea",
  "GNB" = "Guinea-Bissau"
)

countries <- countries %>%
  mutate(country = ifelse(country_code %in% names(country_overrides),
                          country_overrides[country_code], country))

# ---------------------------------------------------------------------------
# 4. Join everything; derive change variables
# ---------------------------------------------------------------------------
df <- countries %>%
  filter(country_code %in% africa_iso3) %>%
  left_join(ptb,           by = "country_code") %>%
  left_join(nmr,           by = "country_code") %>%
  left_join(subregion_map, by = "country_code") %>%
  mutate(
    ptb_rate_change = ptb_rate_2020 - ptb_rate_2010,
    nmr_change      = nmr_2020      - nmr_2010,
    # Direction: improving / worsening / flat
    # Threshold for PTB: 0.2 percentage points across a decade is "real" movement
    ptb_direction = case_when(
      ptb_rate_change <= -0.2 ~ "improving",
      ptb_rate_change >=  0.2 ~ "worsening",
      TRUE                     ~ "flat"
    ),
    # Threshold for NMR: 1 death per 1,000 livebirths across a decade
    nmr_direction = case_when(
      nmr_change <= -1 ~ "improving",
      nmr_change >=  1 ~ "worsening",
      TRUE              ~ "flat"
    ),
    meets_sdg_nmr_2020 = nmr_2020 <= 12  # SDG 3.2 target: NMR ≤ 12 per 1,000
  ) %>%
  arrange(desc(ptb_rate_2020))

# ---------------------------------------------------------------------------
# Sanity checks
# ---------------------------------------------------------------------------
stopifnot(nrow(df) >= 50)
stopifnot(all(c("MWI","NGA","ETH","COD","KEN","ZAF") %in% df$country_code))
complete_rows <- sum(complete.cases(df %>%
  select(ptb_rate_2010, ptb_rate_2020, nmr_2010, nmr_2020)))
cat("African countries with full PTB+NMR (2010 & 2020):", complete_rows, "of", nrow(df), "\n")

# ---------------------------------------------------------------------------
# Round numerics for a tidy CSV (preserve enough precision for tooltips)
# ---------------------------------------------------------------------------
df <- df %>%
  mutate(across(starts_with("ptb_rate") & where(is.numeric),  ~ round(.x, 2)),
         across(starts_with("ptb_count") & where(is.numeric), ~ round(.x)),
         across(starts_with("livebirths") & where(is.numeric),~ round(.x)),
         across(starts_with("nmr") & where(is.numeric),       ~ round(.x, 1)),
         ptb_rate_change = round(ptb_rate_change, 2),
         nmr_change      = round(nmr_change, 1))

# ---------------------------------------------------------------------------
# Write CSV
# ---------------------------------------------------------------------------
write.csv(df, "data/africa_preterm_nmr.csv", row.names = FALSE)
cat("Wrote data/africa_preterm_nmr.csv\n\n")

cat("Top 5 by 2020 PTB rate:\n")
print(df %>% select(country, ptb_rate_2010, ptb_rate_2020,
                    ptb_count_2020, nmr_2010, nmr_2020) %>% head(5))
cat("\nBottom 5 by 2020 PTB rate:\n")
print(df %>% select(country, ptb_rate_2010, ptb_rate_2020,
                    ptb_count_2020, nmr_2010, nmr_2020) %>% tail(5))
cat("\nAfrica totals (2020 PTB count):", sum(df$ptb_count_2020, na.rm=TRUE), "\n")
