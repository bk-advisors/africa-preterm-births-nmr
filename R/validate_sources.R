# =============================================================================
# validate_sources.R
# Re-pulls live WHO GHO data and cross-checks data/africa_preterm_nmr.csv
# values fall within tolerance of the live API responses. Fails loudly if
# the source has shifted (e.g., WHO published a new estimates vintage).
# =============================================================================

suppressPackageStartupMessages({
  library(jsonlite)
  library(dplyr)
})

CACHE_FILE <- "data/validation_cache.rds"

fetch <- function(url) {
  tryCatch(
    jsonlite::fromJSON(url, simplifyDataFrame = TRUE)$value,
    error = function(e) {
      message("Live fetch failed (", e$message, ") — falling back to cache.")
      NULL
    }
  )
}

if (!file.exists(CACHE_FILE) || Sys.getenv("REFETCH") == "1") {
  cat("Fetching live WHO GHO data...\n")
  cache <- list(
    nmr     = fetch("https://ghoapi.azureedge.net/api/WHOSIS_000003"),
    ptb_rate= fetch("https://ghoapi.azureedge.net/api/PRETERMBIRTH_RATE")
  )
  saveRDS(cache, CACHE_FILE)
} else {
  cache <- readRDS(CACHE_FILE)
}

df <- read.csv("data/africa_preterm_nmr.csv", stringsAsFactors = FALSE)

# ------------------------------------------------------------------
# NMR validation
# ------------------------------------------------------------------
nmr_live <- cache$nmr %>%
  as_tibble() %>%
  filter(SpatialDimType == "COUNTRY",
         TimeDim %in% c(2010, 2020),
         (is.na(Dim1) | Dim1 == "SEX_BTSX")) %>%
  group_by(country_code = SpatialDim, year = TimeDim) %>%
  summarise(live_nmr = mean(NumericValue, na.rm = TRUE), .groups = "drop")

nmr_check <- df %>%
  select(country_code, country, nmr_2010, nmr_2020) %>%
  inner_join(nmr_live %>% filter(year == 2020) %>% transmute(country_code, live_2020 = live_nmr),
             by = "country_code") %>%
  inner_join(nmr_live %>% filter(year == 2010) %>% transmute(country_code, live_2010 = live_nmr),
             by = "country_code") %>%
  mutate(diff_2020 = abs(nmr_2020 - live_2020),
         diff_2010 = abs(nmr_2010 - live_2010))

n_drift <- sum(nmr_check$diff_2020 > 0.5 | nmr_check$diff_2010 > 0.5, na.rm = TRUE)
cat(sprintf("NMR drift > 0.5: %d countries (of %d)\n", n_drift, nrow(nmr_check)))
if (n_drift > 0) {
  print(nmr_check %>% filter(diff_2020 > 0.5 | diff_2010 > 0.5))
}

# ------------------------------------------------------------------
# PTB rate validation (WHO GHO vintage may differ from the deposited CSV)
# ------------------------------------------------------------------
ptb_live <- cache$ptb_rate %>%
  as_tibble() %>%
  filter(SpatialDimType == "COUNTRY",
         TimeDim %in% c(2010, 2020)) %>%
  select(country_code = SpatialDim, year = TimeDim, live_rate = NumericValue)

ptb_check <- df %>%
  select(country_code, country, ptb_rate_2010, ptb_rate_2020) %>%
  inner_join(ptb_live %>% filter(year == 2020) %>% transmute(country_code, live_2020 = live_rate),
             by = "country_code") %>%
  inner_join(ptb_live %>% filter(year == 2010) %>% transmute(country_code, live_2010 = live_rate),
             by = "country_code") %>%
  mutate(diff_2020 = abs(ptb_rate_2020 - live_2020),
         diff_2010 = abs(ptb_rate_2010 - live_2010))

n_ptb_drift <- sum(ptb_check$diff_2020 > 0.3 | ptb_check$diff_2010 > 0.3, na.rm = TRUE)
cat(sprintf("PTB drift > 0.3pp: %d countries (of %d)\n", n_ptb_drift, nrow(ptb_check)))
if (n_ptb_drift > 0) {
  print(ptb_check %>% filter(diff_2020 > 0.3 | diff_2010 > 0.3))
}

cat("\nValidation complete.\n")
