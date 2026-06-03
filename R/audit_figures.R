# =============================================================================
# audit_figures.R
# Verifies the headline numbers used in chart titles, subtitles, and
# the Morgan Housel-style narrative against data/africa_preterm_nmr.csv.
# Fails loudly if any claim drifts.
# =============================================================================

suppressPackageStartupMessages({
  library(dplyr)
})

df <- read.csv("data/africa_preterm_nmr.csv", stringsAsFactors = FALSE)

cat("=========================================================\n")
cat("AUDIT — Africa preterm births & NMR\n")
cat("=========================================================\n\n")

assert <- function(label, claim, expected, tol = 0.5) {
  observed <- as.numeric(claim)
  ok <- abs(observed - expected) <= tol
  status <- if (ok) "PASS" else "FAIL"
  cat(sprintf("  [%s] %-55s  observed=%s  expected~%s\n",
              status, label, format(observed), format(expected)))
  if (!ok) stop("AUDIT FAILED: ", label, call. = FALSE)
}

# --- Claim 1: Malawi has the highest African PTB rate at ~14.5% (2020) ---
mwi <- df %>% filter(country_code == "MWI")
assert("Malawi 2020 PTB rate ≈ 14.5%",
       mwi$ptb_rate_2020, 14.5, tol = 0.3)
assert("Malawi 2010 PTB rate ≈ 14.6%",
       mwi$ptb_rate_2010, 14.6, tol = 0.3)

# --- Claim 2: Top of ranking by 2020 PTB rate is Malawi ---
top_country <- df %>% arrange(desc(ptb_rate_2020)) %>% slice(1) %>% pull(country_code)
stopifnot(top_country == "MWI")
cat("  [PASS] Top-ranked country by 2020 PTB rate = MWI\n")

# --- Claim 3: Africa-wide 2020 preterm birth count ≈ 4.4M ---
total_ptb_2020 <- sum(df$ptb_count_2020, na.rm = TRUE)
assert("Africa total 2020 preterm births ≈ 4.4 million",
       total_ptb_2020 / 1e6, 4.4, tol = 0.3)

# --- Claim 4: Africa-wide 2010 preterm count was lower than 2020 ---
total_ptb_2010 <- sum(df$ptb_count_2010, na.rm = TRUE)
delta <- total_ptb_2020 - total_ptb_2010
cat(sprintf("  [INFO] Africa 2010→2020 preterm change: +%s babies/year\n",
            format(round(delta), big.mark = ",")))
stopifnot(delta > 400000 && delta < 800000)
cat("  [PASS] Decade-over-decade increase falls in 400k–800k band (paper says ~560k)\n")

# --- Claim 5: Nigeria absolute count 2020 is the largest in Africa ---
top_count_country <- df %>% arrange(desc(ptb_count_2020)) %>% slice(1) %>% pull(country_code)
stopifnot(top_count_country == "NGA")
nga_count <- df %>% filter(country_code == "NGA") %>% pull(ptb_count_2020)
assert("Nigeria 2020 preterm count ≈ 774,000",
       nga_count / 1000, 774, tol = 50)

# --- Claim 6: Most African countries are "flat" on PTB direction ---
direction_summary <- df %>% count(ptb_direction)
print(direction_summary)
flat_share <- direction_summary %>% filter(ptb_direction == "flat") %>% pull(n) / nrow(df)
cat(sprintf("  [INFO] Share of countries with FLAT PTB change: %.0f%%\n", flat_share * 100))
stopifnot(flat_share > 0.5)
cat("  [PASS] >50% of African countries show no measurable PTB change\n")

# --- Claim 7: Few countries meet SDG 3.2 NMR ≤12 target ---
sdg_count <- sum(df$meets_sdg_nmr_2020, na.rm = TRUE)
cat(sprintf("  [INFO] African countries meeting SDG 3.2 NMR target (≤12/1,000): %d of %d\n",
            sdg_count, nrow(df)))
stopifnot(sdg_count <= 10)
cat("  [PASS] Fewer than 10 African countries meet SDG 3.2 NMR target\n")

# --- Claim 8: NMR has fallen across the continent (most countries improving) ---
nmr_dir <- df %>% count(nmr_direction)
print(nmr_dir)
improving_share <- nmr_dir %>% filter(nmr_direction == "improving") %>% pull(n) / nrow(df)
cat(sprintf("  [INFO] Share of countries with IMPROVING NMR: %.0f%%\n", improving_share * 100))
stopifnot(improving_share > 0.7)
cat("  [PASS] >70% of African countries show improving NMR\n")

cat("\n=========================================================\n")
cat("All audit checks PASSED.\n")
cat("=========================================================\n")
