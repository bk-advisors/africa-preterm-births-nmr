// Scene 3 : the lost decade as a heatmap.
// Rows = 54 African countries sorted by 2020 PTB rate (high at top).
// Columns = years 2010-2020. Cells = colour-coded by rate.
// The story you SEE: horizontal stripes. Each country's row is essentially
// one constant colour from 2010 to 2020. The decade did not move the dial
// in any country.

import {
  clearGroups, clearNarration, hideCallout, ptbColor, setSection,
  showModeSwitch, updateCallout,
} from "../helpers.js";
import {
  WIDTH, HEIGHT, BASE_YEAR, TARGET_YEAR, HIC_REFERENCE_RATE, seriesByIso,
} from "../main.js";

const PAD_TOP = 100, PAD_BOTTOM = 70, PAD_LEFT = 130, PAD_RIGHT = 80;

export default async function trendSmallMultiples({ state, groups, signal }) {
  clearGroups(groups, ["multiples"]);
  clearNarration();
  hideCallout();
  showModeSwitch(false);

  const countriesByRate = state.countries.slice()
    .sort((a, b) => b.ptb_rate_2020 - a.ptb_rate_2020);

  setSection({
    title: "Eleven years, one chart",
    body: `
      Rows are countries, columns are years from 2010 to 2020. Each cell is
      coloured by that country's preterm birth rate in that year. Amber sits
      at the high-income reference of about ${HIC_REFERENCE_RATE}%; darker
      red is higher.
      <br/><br/>
      Reading across any row, the colour stays roughly constant. That is the
      lost decade in a single picture: where each country started in 2010 is
      almost exactly where it finished in 2020.
      <br/><br/>
      Reading down any column, the columns look like each other. The
      continent's overall pattern in 2010 is broadly the same as in 2020. No
      region got measurably better.
      <br/><br/>
      <em style="color:#888;">Hover any row to see that country's full profile.</em>
    `,
  });

  if (signal.aborted) return;

  const g = groups.multiples.style("opacity", 1);
  g.selectAll("*").remove();

  // Header
  g.append("text").attr("x", WIDTH / 2).attr("y", 38).attr("text-anchor", "middle")
    .style("font", "300 22px 'Oswald',system-ui,sans-serif").style("fill", "#242852")
    .text("Eleven years of nothing moving");
  g.append("text").attr("x", WIDTH / 2).attr("y", 60).attr("text-anchor", "middle")
    .style("font", "12px 'Open Sans',system-ui,sans-serif").style("fill", "#888")
    .text("Preterm birth rate by country × year (54 × 11 = 594 cells)");

  const years = [];
  for (let y = BASE_YEAR; y <= TARGET_YEAR; y++) years.push(y);

  const cellW = (WIDTH - PAD_LEFT - PAD_RIGHT) / years.length;
  const cellH = (HEIGHT - PAD_TOP - PAD_BOTTOM) / countriesByRate.length;

  // X axis (years on top).
  years.forEach((yr, i) => {
    g.append("text")
      .attr("x", PAD_LEFT + i * cellW + cellW / 2)
      .attr("y", PAD_TOP - 8)
      .attr("text-anchor", "middle")
      .style("font", "10px 'Open Sans',system-ui,sans-serif").style("fill", "#666")
      .text(yr);
  });

  // Rows.
  countriesByRate.forEach((c, ri) => {
    const series = seriesByIso.get(c.iso3) ?? [];
    const seriesByYear = new Map(series.map((p) => [p.year, p]));
    const ry = PAD_TOP + ri * cellH;

    // Country label (right side, alongside 2020 rate).
    g.append("text")
      .attr("x", PAD_LEFT - 6).attr("y", ry + cellH / 2 + 3)
      .attr("text-anchor", "end")
      .style("font", "9.5px 'Open Sans',system-ui,sans-serif").style("fill", "#444")
      .text(c.name.length > 18 ? c.name.slice(0, 16) + "…" : c.name);

    // Cells.
    years.forEach((yr, ci) => {
      const point = seriesByYear.get(yr);
      const rate = point ? point.rate : null;
      g.append("rect")
        .attr("x", PAD_LEFT + ci * cellW)
        .attr("y", ry + 1)
        .attr("width", cellW - 1)
        .attr("height", Math.max(1, cellH - 1))
        .attr("fill", rate != null ? ptbColor(rate) : "#f0eee8")
        .style("cursor", "pointer")
        .attr("opacity", 0)
        .on("mouseover", () => {
          updateCallout(c);
          g.selectAll("g.row-hover").remove();
          g.append("g").attr("class", "row-hover").append("rect")
            .attr("x", PAD_LEFT - 2).attr("y", ry - 1)
            .attr("width", years.length * cellW + 4).attr("height", cellH + 2)
            .attr("fill", "none").attr("stroke", "#242852").attr("stroke-width", 1.4);
        })
        .on("mouseout", () => {
          hideCallout();
          g.selectAll("g.row-hover").remove();
        })
        .transition()
        .duration(300)
        .delay(ri * 8 + ci * 12)
        .attr("opacity", 1);
    });

    // 2020 rate label on far right : but only when it differs from the row
    // above (otherwise the screen fills with a wall of identical "9.3%" labels
    // since many countries are rate-tied).
    const myLabel = c.ptb_rate_2020.toFixed(1) + "%";
    const prevC = countriesByRate[ri - 1];
    const prevLabel = prevC ? prevC.ptb_rate_2020.toFixed(1) + "%" : null;
    if (myLabel !== prevLabel) {
      g.append("text")
        .attr("x", PAD_LEFT + years.length * cellW + 6)
        .attr("y", ry + cellH / 2 + 3)
        .style("font", "9.5px 'Open Sans',system-ui,sans-serif").style("fill", "#444")
        .text(myLabel);
    }
  });

  // Inline colour-scale legend (bottom).
  const LX = PAD_LEFT, LY = HEIGHT - 42, LW = 200, LH = 9;
  const defs = g.append("defs");
  const grad = defs.append("linearGradient").attr("id", "hm-grad").attr("x1", "0%").attr("x2", "100%");
  [5, 8, 10, 12, 15].forEach((s) => {
    grad.append("stop").attr("offset", `${((s - 5) / 10) * 100}%`)
      .attr("stop-color", ptbColor(s));
  });
  g.append("rect").attr("x", LX).attr("y", LY).attr("width", LW).attr("height", LH)
    .attr("fill", "url(#hm-grad)").attr("stroke", "#d8d4c8").attr("stroke-width", 0.5);
  ["5%", "10%", "15%"].forEach((s, i) => {
    g.append("text").attr("x", LX + (i / 2) * LW).attr("y", LY + LH + 12)
      .attr("text-anchor", i === 0 ? "start" : i === 2 ? "end" : "middle")
      .style("font", "10px 'Open Sans',system-ui,sans-serif").style("fill", "#666")
      .text(s);
  });
  g.append("text").attr("x", LX + LW + 20).attr("y", LY + LH - 1)
    .style("font", "10px 'Open Sans',system-ui,sans-serif").style("fill", "#888")
    .text("Preterm birth rate. Source: Ohuma et al., Lancet 2023.");
}
