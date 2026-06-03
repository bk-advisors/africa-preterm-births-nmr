// Scene 1 : burden treemap.
// Each African country is a rectangle sized by its 2020 preterm count, coloured
// by its preterm birth rate. The eye sees instantly:
//   * the count burden lives in a handful of high-fertility countries
//     (Nigeria, Ethiopia, DRC dominate the rectangle map),
//   * the rate problem cuts across both big and small countries
//     (colour is uncorrelated with size).
// Deliberately chosen over a choropleth to break the visual cliché and
// foreground the absolute-burden story.

import {
  clearGroups, clearNarration, hideCallout, ptbColor, setSection,
  showModeSwitch, updateCallout, contrastLabel,
} from "../helpers.js";
import { WIDTH, HEIGHT, HIC_REFERENCE_RATE } from "../main.js";

const PAD_TOP = 75, PAD_BOTTOM = 70, PAD_LEFT = 30, PAD_RIGHT = 30;

export default async function baselineChoropleth({ state, groups, signal }) {
  clearGroups(groups, ["choropleth"]);
  clearNarration();
  hideCallout();
  showModeSwitch(false);

  const totalCount = d3.sum(state.countries, (c) => c.ptb_count_2020);
  const ranked = state.countries.slice().sort((a, b) => b.ptb_count_2020 - a.ptb_count_2020);
  const top3 = ranked.slice(0, 3);
  const top3Share = Math.round(d3.sum(top3, (c) => c.ptb_count_2020) / totalCount * 100);

  setSection({
    title: "Where Africa's preterm burden lives",
    body: `
      Each rectangle is one African country. Tile size shows the number of
      preterm babies born in 2020 and colour shows the preterm birth rate.
      Amber on the legend marks the high-income reference of about
      ${HIC_REFERENCE_RATE}%.
      <br/><br/>
      <strong>${top3[0].name}</strong> (${(top3[0].ptb_count_2020/1000).toFixed(0)}K),
      <strong>${top3[1].name}</strong> (${(top3[1].ptb_count_2020/1000).toFixed(0)}K) and
      <strong>${top3[2].name}</strong> (${(top3[2].ptb_count_2020/1000).toFixed(0)}K)
      together account for roughly <strong>${top3Share}%</strong> of all
      preterm births on the continent.
      <br/><br/>
      Size and colour do not track each other. The biggest rectangles span
      the full colour range, which means the count burden concentrates in the
      most populous countries while the elevated rate is a problem almost
      everywhere on the map.
      <br/><br/>
      <em style="color:#888;">Hover any tile to see that country's 2010 vs
      2020 profile.</em>
    `,
  });

  if (signal.aborted) return;

  const g = groups.choropleth.style("opacity", 1);
  g.selectAll("*").remove();

  // Header
  g.append("text").attr("x", WIDTH / 2).attr("y", 38).attr("text-anchor", "middle")
    .style("font", "300 22px 'Oswald',system-ui,sans-serif").style("fill", "#242852")
    .text("Africa's preterm burden, 2020");
  g.append("text").attr("x", WIDTH / 2).attr("y", 60).attr("text-anchor", "middle")
    .style("font", "12px 'Open Sans',system-ui,sans-serif").style("fill", "#888")
    .text("Tile area = preterm babies that year · colour = preterm birth rate");

  // Build hierarchy and lay out a treemap.
  const root = d3.hierarchy({ children: state.countries })
    .sum((d) => d.ptb_count_2020 || 0)
    .sort((a, b) => b.value - a.value);

  const treemapW = WIDTH - PAD_LEFT - PAD_RIGHT;
  const treemapH = HEIGHT - PAD_TOP - PAD_BOTTOM - 30;  // leave room for legend
  d3.treemap()
    .size([treemapW, treemapH])
    .paddingInner(2)
    .round(true)(root);

  const leaves = root.leaves();

  const tiles = g.selectAll("g.tile").data(leaves, (d) => d.data.iso3)
    .enter().append("g")
    .attr("class", "tile")
    .attr("transform", (d) => `translate(${PAD_LEFT + d.x0},${PAD_TOP + d.y0})`)
    .style("cursor", "pointer");

  tiles.append("rect")
    .attr("width", (d) => d.x1 - d.x0)
    .attr("height", (d) => d.y1 - d.y0)
    .attr("fill", (d) => ptbColor(d.data.ptb_rate_2020))
    .attr("opacity", 0)
    .attr("stroke", "#fff").attr("stroke-width", 1.2)
    .on("mouseover", (_e, d) => {
      updateCallout(d.data);
      tiles.selectAll("rect").attr("opacity", (dd) => dd.data.iso3 === d.data.iso3 ? 1 : 0.3);
    })
    .on("mouseout", () => {
      hideCallout();
      tiles.selectAll("rect").attr("opacity", 1);
    })
    .transition().duration(700).delay((_d, i) => i * 18).attr("opacity", 1);

  // Labels : name + rate, only where the tile is big enough.
  // Strategy for the name: prefer full name; if it overflows, fall back to ISO
  // (never let text spill outside the tile : that's the bug we're avoiding).
  tiles.each(function (d) {
    const w = d.x1 - d.x0, h = d.y1 - d.y0;
    if (w < 36 || h < 22) return;  // skip tiny tiles
    const sel = d3.select(this);
    const fill = contrastLabel(d.data.ptb_rate_2020);

    // Reserve 8px of padding inside the tile.
    const usableW = w - 12;
    // Empirical: Open Sans 11px 600-weight averages ~6.1 px per character.
    const fitsFullName = d.data.name.length * 6.1 <= usableW;
    const label = fitsFullName ? d.data.name : d.data.iso3;

    sel.append("text")
      .attr("x", 6).attr("y", 14)
      .style("font", "600 11px 'Open Sans',system-ui,sans-serif").style("fill", fill)
      .text(label)
      .style("opacity", 0)
      .transition().delay(750 + (leaves.indexOf(d)) * 18).duration(300)
      .style("opacity", 1);
    if (h >= 36) {
      sel.append("text")
        .attr("x", 6).attr("y", 28)
        .style("font", "600 10px 'Open Sans',system-ui,sans-serif").style("fill", fill)
        .text(d.data.ptb_rate_2020.toFixed(1) + "%")
        .style("opacity", 0)
        .transition().delay(800 + (leaves.indexOf(d)) * 18).duration(300)
        .style("opacity", 0.85);
    }
  });

  drawColorLegend(g);
}

function drawColorLegend(g) {
  const LX = PAD_LEFT, LY = HEIGHT - 36, LW = 220, LH = 10;
  const stops = [5, 8, 10, 12, 15];
  const defs = g.append("defs");
  const gradId = "ptb-tm-legend-grad";
  const grad = defs.append("linearGradient")
    .attr("id", gradId).attr("x1", "0%").attr("x2", "100%");
  stops.forEach((s) => {
    grad.append("stop")
      .attr("offset", `${((s - 5) / 10) * 100}%`)
      .attr("stop-color", ptbColor(s));
  });

  g.append("rect")
    .attr("x", LX).attr("y", LY).attr("width", LW).attr("height", LH)
    .attr("fill", `url(#${gradId})`).attr("stroke", "#d8d4c8").attr("stroke-width", 0.6);

  const tx = LX + ((HIC_REFERENCE_RATE - 5) / 10) * LW;
  g.append("line")
    .attr("x1", tx).attr("x2", tx).attr("y1", LY - 4).attr("y2", LY + LH + 4)
    .attr("stroke", "#242852").attr("stroke-width", 1.2);
  g.append("text")
    .attr("x", tx).attr("y", LY - 6).attr("text-anchor", "middle")
    .style("font", "10px 'Open Sans',system-ui,sans-serif").style("fill", "#242852")
    .text("HIC ~8%");

  [5, 10, 15].forEach((s) => {
    const x = LX + ((s - 5) / 10) * LW;
    g.append("text").attr("x", x).attr("y", LY + LH + 14).attr("text-anchor", "middle")
      .style("font", "10px 'Open Sans',system-ui,sans-serif").style("fill", "#666")
      .text(s + "%");
  });
  g.append("text").attr("x", LX + LW + 16).attr("y", LY + LH - 1)
    .style("font", "10px 'Open Sans',system-ui,sans-serif").style("fill", "#888")
    .text("Preterm birth rate (% of livebirths)");
}
