# =============================================================================
# africa-preterm-nmr-linkedin.R
# Static PNG exports of the paired dumbbell chart for LinkedIn.
#   * Portrait  (4:5)   — for image posts
#   * Landscape (1.91:1) — for link share previews
# =============================================================================

suppressPackageStartupMessages({
  library(ggplot2)
  library(dplyr)
  library(tidyr)
  library(patchwork)
  library(scales)
})

source("R/theme_bka.R")

df <- read.csv("data/africa_preterm_nmr.csv", stringsAsFactors = FALSE) %>%
  arrange(desc(ptb_rate_2020)) %>%
  mutate(country = factor(country, levels = rev(country)))

# --- Palette ---
BKA_NAVY    <- "#242852"
BKA_GREY    <- "#B0B0B0"
BKA_AMBER   <- "#F8A623"
BKA_LIME    <- "#83BD00"
BKA_FLAT    <- "#D9D9D9"
BKA_TEXT    <- "#606060"
BKA_TITLE   <- "#242852"
BRAND_COLOR <- "#F8A623"

direction_palette <- c("improving" = BKA_LIME,
                       "worsening" = BKA_AMBER,
                       "flat"      = BKA_FLAT)

build_plot <- function(font_scale = 1, title_size = 19, subtitle_size = 12, caption_size = 9) {

  ptb_plot <- ggplot() +
    geom_segment(data = df,
                 aes(y = country, yend = country,
                     x = ptb_rate_2010, xend = ptb_rate_2020,
                     color = ptb_direction),
                 linewidth = 1.6, lineend = "round") +
    geom_point(data = df, aes(x = ptb_rate_2010, y = country),
               color = BKA_GREY, size = 3.6 * font_scale) +
    geom_point(data = df, aes(x = ptb_rate_2020, y = country),
               color = BKA_NAVY, size = 4.4 * font_scale) +
    geom_text(data = df,
              aes(y = country,
                  x = pmax(ptb_rate_2020, ptb_rate_2010) + 0.25,
                  label = paste0(formatC(ptb_rate_2020, format="f", digits=1), "%")),
              hjust = 0, family = "Lato",
              size = 3.0 * font_scale, color = BKA_NAVY, fontface = "bold") +
    scale_color_manual(values = direction_palette, guide = "none") +
    scale_x_continuous(limits = c(5, 17),
                       breaks = c(6, 8, 10, 12, 14, 16),
                       labels = function(x) paste0(x, "%"),
                       position = "top",
                       expand = expansion(mult = c(0, 0.02))) +
    labs(x = NULL, y = NULL,
         title = "Preterm birth rate",
         subtitle = "% of livebirths") +
    theme_bka() +
    theme(
      panel.grid.major.x = element_line(color = "#E8E8E8", linewidth = 0.3),
      panel.grid.major.y = element_blank(),
      panel.grid.minor   = element_blank(),
      axis.text.y        = element_text(family = "Lato", size = 10 * font_scale,
                                         color = BKA_TEXT, hjust = 1,
                                         margin = margin(r = 6)),
      axis.ticks         = element_blank(),
      axis.text.x.top    = element_text(family = "Lato", size = 11 * font_scale, color = BKA_TEXT),
      axis.line.y.left   = element_blank(),
      plot.title         = element_text(family = "Lato", face = "bold",
                                        size = 14 * font_scale, color = BKA_TITLE,
                                        margin = margin(b = 2)),
      plot.subtitle      = element_text(family = "Lato", size = 11 * font_scale,
                                        color = BKA_TEXT, margin = margin(b = 8)),
      plot.margin        = margin(8, 12, 8, 8)
    )

  sdg_label_df <- data.frame(
    country = factor(levels(df$country)[1], levels = levels(df$country)),
    x = 12.5,
    label = "SDG 3.2 target (≤12)"
  )

  nmr_x_max <- max(df$nmr_2010, df$nmr_2020, na.rm = TRUE) * 1.1

  nmr_plot <- ggplot() +
    geom_vline(xintercept = 12, linetype = "dashed",
               color = BKA_LIME, linewidth = 0.55) +
    geom_text(data = sdg_label_df,
              aes(x = x, y = country, label = label),
              hjust = 0, vjust = -0.5,
              family = "Lato", size = 3.0 * font_scale,
              color = BKA_LIME, fontface = "italic") +
    geom_segment(data = df,
                 aes(y = country, yend = country,
                     x = nmr_2010, xend = nmr_2020,
                     color = nmr_direction),
                 linewidth = 1.6, lineend = "round") +
    geom_point(data = df, aes(x = nmr_2010, y = country),
               color = BKA_GREY, size = 3.6 * font_scale) +
    geom_point(data = df, aes(x = nmr_2020, y = country),
               color = BKA_NAVY, size = 4.4 * font_scale) +
    geom_text(data = df,
              aes(y = country,
                  x = pmax(nmr_2010, nmr_2020) + 0.6,
                  label = formatC(nmr_2020, format="f", digits=0)),
              hjust = 0, family = "Lato",
              size = 3.0 * font_scale, color = BKA_NAVY, fontface = "bold") +
    scale_color_manual(values = direction_palette, guide = "none") +
    scale_x_continuous(limits = c(0, nmr_x_max),
                       breaks = c(10, 20, 30, 40),
                       position = "top",
                       expand = expansion(mult = c(0, 0.02))) +
    labs(x = NULL, y = NULL,
         title = "Neonatal mortality rate",
         subtitle = "deaths per 1,000 livebirths (in first 28 days)") +
    theme_bka() +
    theme(
      panel.grid.major.x = element_line(color = "#E8E8E8", linewidth = 0.3),
      panel.grid.major.y = element_blank(),
      panel.grid.minor   = element_blank(),
      axis.text.y        = element_blank(),
      axis.ticks         = element_blank(),
      axis.text.x.top    = element_text(family = "Lato", size = 11 * font_scale, color = BKA_TEXT),
      axis.line.y.left   = element_blank(),
      plot.title         = element_text(family = "Lato", face = "bold",
                                        size = 14 * font_scale, color = BKA_TITLE,
                                        margin = margin(b = 2)),
      plot.subtitle      = element_text(family = "Lato", size = 11 * font_scale,
                                        color = BKA_TEXT, margin = margin(b = 8)),
      plot.margin        = margin(8, 8, 8, 8)
    )

  brand_bar <- ggplot() +
    annotate("rect", xmin = 0, xmax = 1,    ymin = 0.55, ymax = 0.70, fill = BRAND_COLOR) +
    annotate("rect", xmin = 0, xmax = 0.04, ymin = 0.05, ymax = 0.55, fill = BRAND_COLOR) +
    scale_x_continuous(limits = c(0, 1), expand = c(0, 0)) +
    scale_y_continuous(limits = c(0, 1), expand = c(0, 0)) +
    theme_void()

  legend_plot <- ggplot() +
    annotate("point", x = 0.05, y = 0.5, color = BKA_GREY, size = 4 * font_scale) +
    annotate("text",  x = 0.075, y = 0.5, hjust = 0, label = "2010",
             family = "Lato", size = 3.7 * font_scale, color = BKA_TEXT) +
    annotate("point", x = 0.18, y = 0.5, color = BKA_NAVY, size = 4.8 * font_scale) +
    annotate("text",  x = 0.205, y = 0.5, hjust = 0, label = "2020",
             family = "Lato", size = 3.7 * font_scale, color = BKA_TEXT) +
    annotate("segment", x = 0.36, xend = 0.41, y = 0.5, yend = 0.5,
             color = BKA_LIME, linewidth = 2) +
    annotate("text", x = 0.42, y = 0.5, hjust = 0, label = "Improving",
             family = "Lato", size = 3.7 * font_scale, color = BKA_TEXT) +
    annotate("segment", x = 0.55, xend = 0.60, y = 0.5, yend = 0.5,
             color = BKA_AMBER, linewidth = 2) +
    annotate("text", x = 0.61, y = 0.5, hjust = 0, label = "Worsening",
             family = "Lato", size = 3.7 * font_scale, color = BKA_TEXT) +
    annotate("segment", x = 0.74, xend = 0.79, y = 0.5, yend = 0.5,
             color = BKA_FLAT, linewidth = 2) +
    annotate("text", x = 0.80, y = 0.5, hjust = 0, label = "Flat / no measurable change",
             family = "Lato", size = 3.7 * font_scale, color = BKA_TEXT) +
    scale_x_continuous(limits = c(0, 1), expand = c(0, 0)) +
    scale_y_continuous(limits = c(0, 1), expand = c(0, 0)) +
    theme_void()

  (brand_bar / legend_plot / (ptb_plot | nmr_plot)) +
    plot_layout(heights = c(0.015, 0.025, 1)) +
    plot_annotation(
      title    = "Africa's lost decade on preterm births",
      subtitle = "Between 2010 and 2020, not a single African country measurably\nreduced its preterm birth rate — yet 614,000 more babies were born too early\neach year as fertility outpaced progress. Neonatal mortality has fallen across\n49 of 54 countries, but only 9 meet the SDG 3.2 target (≤12 per 1,000).",
      caption  = paste0(
        "Sources: Ohuma et al., The Lancet (2023) for preterm birth estimates; ",
        "UN IGME via WHO Global Health Observatory for neonatal mortality | BK Advisors — bk-advisors.github.io"
      ),
      theme = theme(
        plot.title    = element_text(family = "Lato", face = "bold",
                                     size = title_size, color = BKA_TITLE,
                                     margin = margin(t = 8, b = 4),
                                     lineheight = 1.15),
        plot.subtitle = element_text(family = "Lato", size = subtitle_size,
                                     color = BKA_TEXT, margin = margin(b = 10),
                                     lineheight = 1.3),
        plot.caption  = element_text(family = "Lato", size = caption_size,
                                     color = BKA_TEXT, hjust = 0,
                                     margin = margin(t = 12))
      )
    )
}

# ---- Portrait 4:5 (3000 x 3750 @ 300dpi) ----
portrait <- build_plot(font_scale = 1.6, title_size = 22, subtitle_size = 14, caption_size = 10)
ggsave("output/africa-preterm-nmr.png", portrait,
       width = 10, height = 12.5, dpi = 300, bg = "white")
cat("Wrote output/africa-preterm-nmr.png (portrait 4:5)\n")

# ---- Landscape 1.91:1 (4200 x 2200 @ 300dpi) ----
landscape <- build_plot(font_scale = 1.4, title_size = 20, subtitle_size = 13, caption_size = 10)
ggsave("output/africa-preterm-nmr-wide.png", landscape,
       width = 14, height = 7.33, dpi = 300, bg = "white")
cat("Wrote output/africa-preterm-nmr-wide.png (landscape 1.91:1)\n")
