// Scene 2 : slope chart of ALL 54 African countries, preterm birth rate
// 2010 vs 2020. The dense forest of nearly-horizontal lines is the lost
// decade made literal: lots of countries, very little vertical motion.
// A handful of movers (improvers in blue, worseners in red) get highlighted
// + direct-labelled; everyone else fades to grey.

import {
  clearGroups, clearNarration, hideCallout, setSection,
  showModeSwitch, updateCallout,
} from "../helpers.js";
import { WIDTH, HEIGHT, HIC_REFERENCE_RATE } from "../main.js";

const PAD_LEFT = 110, PAD_RIGHT = 130, PAD_TOP = 110, PAD_BOTTOM = 80;

export default async function topByPtb({ state, groups, signal }) {
  clearGroups(groups, ["bars"]);
  clearNarration();
  hideCallout();
  showModeSwitch(false);

  const countries = state.countries.slice();
  const improvers = countries.filter((c) => c.ptb_direction === "improving");
  const worseners = countries.filter((c) => c.ptb_direction === "worsening");
  const flat      = countries.filter((c) => c.ptb_direction === "flat");

  setSection({
    title: "Did anyone move?",
    body: `
      Each line connects a country's preterm birth rate in 2010 to its rate
      in 2020. All <strong>${countries.length}</strong> African countries are
      on the chart, and almost every line runs close to horizontal.
      <br/><br/>
      <span style="color:#005CB9;font-weight:600;">${improvers.length} improved</span>
      (rate fell by 0.2 percentage points or more),
      <span style="color:#bc4749;font-weight:600;">${worseners.length} worsened</span>
      (rate rose by the same amount) and
      <span style="color:#888;font-weight:600;">${flat.length} stayed flat</span>.
      Most countries are flat.
      <br/><br/>
      The amber dashed line marks the high-income reference of about
      ${HIC_REFERENCE_RATE}%. Most African countries spent the entire decade
      above it.
      <br/><br/>
      <em style="color:#888;">Hover any line to see the country's full profile.</em>
    `,
  });

  if (signal.aborted) return;

  const g = groups.bars.style("opacity", 1);
  g.selectAll("*").remove();

  g.append("text").attr("x", WIDTH / 2).attr("y", 50).attr("text-anchor", "middle")
    .style("font", "300 22px 'Oswald',system-ui,sans-serif").style("fill", "#242852")
    .text("Preterm birth rate, 2010 → 2020");
  g.append("text").attr("x", WIDTH / 2).attr("y", 72).attr("text-anchor", "middle")
    .style("font", "12px 'Open Sans',system-ui,sans-serif").style("fill", "#888")
    .text("One line per African country (n = 54)");

  // Scales
  const yMax = d3.max(countries, (c) => Math.max(c.ptb_rate_2010, c.ptb_rate_2020)) + 0.5;
  const yMin = d3.min(countries, (c) => Math.min(c.ptb_rate_2010, c.ptb_rate_2020)) - 0.5;
  const y = d3.scaleLinear().domain([yMin, yMax]).range([HEIGHT - PAD_BOTTOM, PAD_TOP]);

  const X_LEFT  = PAD_LEFT + 40;
  const X_RIGHT = WIDTH - PAD_RIGHT - 40;

  // Column labels.
  g.append("text").attr("x", X_LEFT).attr("y", PAD_TOP - 14)
    .attr("text-anchor", "middle")
    .style("font", "600 13px 'Open Sans',system-ui,sans-serif").style("fill", "#242852")
    .text("2010");
  g.append("text").attr("x", X_RIGHT).attr("y", PAD_TOP - 14)
    .attr("text-anchor", "middle")
    .style("font", "600 13px 'Open Sans',system-ui,sans-serif").style("fill", "#bc4749")
    .text("2020");

  // HIC reference line.
  g.append("line")
    .attr("x1", X_LEFT - 30).attr("x2", X_RIGHT + 30)
    .attr("y1", y(HIC_REFERENCE_RATE)).attr("y2", y(HIC_REFERENCE_RATE))
    .attr("stroke", "#F8A623").attr("stroke-width", 1.4)
    .attr("stroke-dasharray", "5 3");
  g.append("text").attr("x", X_LEFT - 36).attr("y", y(HIC_REFERENCE_RATE) + 4)
    .attr("text-anchor", "end")
    .style("font", "600 10px 'Open Sans',system-ui,sans-serif").style("fill", "#F8A623")
    .text(`HIC ref ${HIC_REFERENCE_RATE}%`);

  // Y ticks on both sides.
  for (let v = Math.ceil(yMin); v <= Math.floor(yMax); v += 2) {
    g.append("text").attr("x", PAD_LEFT - 6).attr("y", y(v) + 4)
      .attr("text-anchor", "end")
      .style("font", "10px 'Open Sans',system-ui,sans-serif").style("fill", "#888")
      .text(v + "%");
    g.append("text").attr("x", WIDTH - PAD_RIGHT + 6).attr("y", y(v) + 4)
      .style("font", "10px 'Open Sans',system-ui,sans-serif").style("fill", "#888")
      .text(v + "%");
  }

  // Lines : non-movers first (grey), then movers (colored) so they sit on top.
  const colorFor = (d) =>
    d.ptb_direction === "improving" ? "#005CB9"
    : d.ptb_direction === "worsening" ? "#bc4749"
    : "#c4c0b6";

  const widthFor = (d) => d.ptb_direction === "flat" ? 1.0 : 1.8;
  const opacityFor = (d) => d.ptb_direction === "flat" ? 0.45 : 0.95;

  const sortedForRender = countries.slice().sort((a, b) => {
    // flat first, then improvers/worseners on top
    const r = (x) => x.ptb_direction === "flat" ? 0 : 1;
    return r(a) - r(b);
  });

  const lines = g.selectAll("g.slope").data(sortedForRender, (d) => d.iso3)
    .enter().append("g").attr("class", "slope")
    .style("cursor", "pointer")
    .on("mouseover", function (_e, d) {
      updateCallout(d);
      g.selectAll("g.slope").style("opacity", (dd) => dd.iso3 === d.iso3 ? 1 : 0.18);
    })
    .on("mouseout", () => {
      hideCallout();
      g.selectAll("g.slope").style("opacity", 1);
    });

  lines.append("line")
    .attr("x1", X_LEFT).attr("y1", (d) => y(d.ptb_rate_2010))
    .attr("x2", X_LEFT).attr("y2", (d) => y(d.ptb_rate_2010))
    .attr("stroke", colorFor)
    .attr("stroke-width", widthFor)
    .attr("opacity", opacityFor)
    .transition().duration(900).delay((_d, i) => i * 10)
    .attr("x2", X_RIGHT).attr("y2", (d) => y(d.ptb_rate_2020));

  // Endpoints.
  lines.append("circle")
    .attr("cx", X_LEFT).attr("cy", (d) => y(d.ptb_rate_2010))
    .attr("r", 0).attr("fill", "#B0B0B0")
    .transition().duration(300).delay(200).attr("r", (d) => d.ptb_direction === "flat" ? 1.8 : 3);
  lines.append("circle")
    .attr("cx", X_RIGHT).attr("cy", (d) => y(d.ptb_rate_2020))
    .attr("r", 0).attr("fill", colorFor)
    .transition().duration(300).delay(1000).attr("r", (d) => d.ptb_direction === "flat" ? 1.8 : 3.5);

  // Direct labels for the MOVERS only (improvers + worseners) with
  // anti-overlap nudging + leader lines from the dot to the displaced label.
  const movers = countries.filter((c) => c.ptb_direction !== "flat");
  const MIN_GAP = 14;
  const labelEntries = movers
    .map((d) => ({ d, y2020: y(d.ptb_rate_2020) }))
    .sort((a, b) => a.y2020 - b.y2020);

  // Walk top-down, pushing each label below the previous if too close.
  for (let i = 1; i < labelEntries.length; i++) {
    const prev = labelEntries[i - 1];
    if (labelEntries[i].y2020 < prev.y2020 + MIN_GAP) {
      labelEntries[i].y2020 = prev.y2020 + MIN_GAP;
    }
  }

  labelEntries.forEach((entry, i) => {
    const naturalY = y(entry.d.ptb_rate_2020);
    const displaced = Math.abs(entry.y2020 - naturalY) > 1;

    // Leader line from the actual endpoint to the displaced label position.
    if (displaced) {
      g.append("line")
        .attr("x1", X_RIGHT + 2).attr("y1", naturalY)
        .attr("x2", X_RIGHT + 10).attr("y2", entry.y2020)
        .attr("stroke", colorFor(entry.d)).attr("stroke-width", 0.7)
        .attr("opacity", 0)
        .transition().delay(1400 + i * 60).duration(400).attr("opacity", 0.7);
    }

    g.append("text")
      .attr("x", X_RIGHT + 12).attr("y", entry.y2020 + 4)
      .style("font", "600 11px 'Open Sans',system-ui,sans-serif")
      .style("fill", colorFor(entry.d))
      .text(`${entry.d.name} (${entry.d.ptb_change > 0 ? "+" : ""}${entry.d.ptb_change.toFixed(1)} pp)`)
      .style("opacity", 0)
      .transition().delay(1400 + i * 60).duration(400).style("opacity", 1);
  });

  // Direct labels for the TOP/BOTTOM extremes (highest and lowest 2020 rates).
  const extremes = [
    countries.slice().sort((a, b) => b.ptb_rate_2020 - a.ptb_rate_2020)[0],
    countries.slice().sort((a, b) => a.ptb_rate_2020 - b.ptb_rate_2020)[0],
  ];
  extremes.forEach((d) => {
    if (movers.some((m) => m.iso3 === d.iso3)) return;  // already labelled
    g.append("text")
      .attr("x", X_LEFT - 12).attr("y", y(d.ptb_rate_2010) + 4)
      .attr("text-anchor", "end")
      .style("font", "600 11px 'Open Sans',system-ui,sans-serif")
      .style("fill", "#242852")
      .text(`${d.name} ${d.ptb_rate_2010.toFixed(1)}%`)
      .style("opacity", 0)
      .transition().delay(1700).duration(400).style("opacity", 1);
  });

  // Legend (bottom).
  const lx = PAD_LEFT, ly = HEIGHT - PAD_BOTTOM + 36;
  g.append("line").attr("x1", lx).attr("x2", lx + 24).attr("y1", ly).attr("y2", ly)
    .attr("stroke", "#005CB9").attr("stroke-width", 2);
  g.append("text").attr("x", lx + 30).attr("y", ly + 4)
    .style("font", "11px 'Open Sans',system-ui,sans-serif").style("fill", "#444")
    .text(`Improving (${improvers.length})`);
  g.append("line").attr("x1", lx + 130).attr("x2", lx + 154).attr("y1", ly).attr("y2", ly)
    .attr("stroke", "#bc4749").attr("stroke-width", 2);
  g.append("text").attr("x", lx + 160).attr("y", ly + 4)
    .style("font", "11px 'Open Sans',system-ui,sans-serif").style("fill", "#444")
    .text(`Worsening (${worseners.length})`);
  g.append("line").attr("x1", lx + 270).attr("x2", lx + 294).attr("y1", ly).attr("y2", ly)
    .attr("stroke", "#c4c0b6").attr("stroke-width", 2);
  g.append("text").attr("x", lx + 300).attr("y", ly + 4)
    .style("font", "11px 'Open Sans',system-ui,sans-serif").style("fill", "#444")
    .text(`Flat / no measurable change (${flat.length})`);
}
