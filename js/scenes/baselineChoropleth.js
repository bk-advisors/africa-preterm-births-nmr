// Scene 1 — Africa choropleth, preterm birth rate 2020.

import {
  africaProjection, clearGroups, clearNarration, hideCallout, isoFromFeature,
  ptbColor, setSection, showModeSwitch, updateCallout,
} from "../helpers.js";
import { WIDTH, HEIGHT, HIC_REFERENCE_RATE } from "../main.js";

export default async function baselineChoropleth({ state, groups, signal }) {
  clearGroups(groups, ["choropleth"]);
  clearNarration();
  hideCallout();
  showModeSwitch(false);

  const idx = new Map(state.countries.map((c) => [c.iso3, c]));
  const ranked = state.countries.slice().sort((a, b) => b.ptb_rate_2020 - a.ptb_rate_2020);
  const worst3 = ranked.slice(0, 3);

  setSection({
    title: "Africa today: preterm birth rate, 2020",
    body: `
      Every African country, coloured by the share of livebirths arriving
      before week 37 of gestation in <strong>2020</strong>. Amber marks
      <strong>${HIC_REFERENCE_RATE}%</strong> — roughly the average across
      high-income countries.
      <br/><br/>
      At the top of the ranking are
      <strong>${worst3[0].name}</strong> (${worst3[0].ptb_rate_2020.toFixed(1)}%),
      <strong>${worst3[1].name}</strong> (${worst3[1].ptb_rate_2020.toFixed(1)}%),
      and <strong>${worst3[2].name}</strong>
      (${worst3[2].ptb_rate_2020.toFixed(1)}%). At the bottom of the ranking, but
      still above 6%, sit a few West African countries.
      <br/><br/>
      <em style="color:#888;">Hover any country for its 2010→2020 profile,
      including neonatal mortality and absolute preterm births.</em>
    `,
  });

  if (signal.aborted) return;

  const projection = africaProjection(state.basemap, WIDTH, HEIGHT);
  const path = d3.geoPath(projection);

  const g = groups.choropleth.style("opacity", 1);
  g.selectAll("*").remove();

  // Country shapes.
  const sel = g.selectAll("path.country-shape").data(state.basemap.features);
  const enter = sel.enter().append("path").attr("class", "country-shape");
  enter.merge(sel)
    .attr("d", path)
    .attr("fill", (f) => {
      const c = idx.get(isoFromFeature(f));
      return c ? ptbColor(c.ptb_rate_2020) : "#f0eee8";
    })
    .attr("stroke", "#fff")
    .attr("stroke-width", 0.7)
    .attr("opacity", 0)
    .style("cursor", "pointer")
    .on("mouseover", (_e, f) => {
      const c = idx.get(isoFromFeature(f));
      if (c) {
        updateCallout(c);
        g.selectAll("path.country-shape").attr("opacity", (ff) =>
          isoFromFeature(ff) === c.iso3 ? 1 : 0.35);
      }
    })
    .on("mouseout", () => {
      hideCallout();
      g.selectAll("path.country-shape").attr("opacity", 1);
    })
    .transition().duration(700).attr("opacity", 1);

  drawColorLegend(g);
}

function drawColorLegend(g) {
  // Bottom-left, clear of Madagascar.
  const LX = 30, LY = 650, LW = 220, LH = 12;
  const stops = [5, 8, 10, 12, 15];
  const defs = g.append("defs");
  const gradId = "ptb-legend-grad";
  const grad = defs.append("linearGradient")
    .attr("id", gradId).attr("x1", "0%").attr("x2", "100%").attr("y1", "0%").attr("y2", "0%");
  stops.forEach((s) => {
    grad.append("stop")
      .attr("offset", `${((s - 5) / 10) * 100}%`)
      .attr("stop-color", ptbColor(s));
  });

  g.append("rect")
    .attr("x", LX).attr("y", LY).attr("width", LW).attr("height", LH)
    .attr("fill", `url(#${gradId})`).attr("stroke", "#d8d4c8").attr("stroke-width", 0.6);

  // High-income reference marker on the legend (8%).
  const tx = LX + ((HIC_REFERENCE_RATE - 5) / 10) * LW;
  g.append("line")
    .attr("x1", tx).attr("x2", tx).attr("y1", LY - 4).attr("y2", LY + LH + 4)
    .attr("stroke", "#242852").attr("stroke-width", 1.2);
  g.append("text")
    .attr("x", tx).attr("y", LY - 8).attr("text-anchor", "middle")
    .style("font", "10px 'Open Sans',system-ui,sans-serif").style("fill", "#242852")
    .text("HIC avg ~8%");

  [5, 10, 15].forEach((s) => {
    const x = LX + ((s - 5) / 10) * LW;
    g.append("text").attr("x", x).attr("y", LY + LH + 14).attr("text-anchor", "middle")
      .style("font", "10px 'Open Sans',system-ui,sans-serif").style("fill", "#666")
      .text(s + "%");
  });
  g.append("text").attr("x", LX).attr("y", LY + LH + 28)
    .style("font", "10px 'Open Sans',system-ui,sans-serif").style("fill", "#888")
    .text("Preterm birth rate, 2020 (% of livebirths)");
}
