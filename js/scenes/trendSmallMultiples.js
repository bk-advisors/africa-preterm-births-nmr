// Scene 3 — small-multiples grid of preterm birth rate trajectories 2010-2020
// for the 12 highest-burden African countries. The flat lines ARE the story.

import {
  clearGroups, clearNarration, hideCallout, setSection,
  showModeSwitch, updateCallout,
} from "../helpers.js";
import {
  WIDTH, HEIGHT, BASE_YEAR, TARGET_YEAR, HIC_REFERENCE_RATE, seriesByIso,
} from "../main.js";

const COLS = 4, ROWS = 3;
const TOP_N = COLS * ROWS;          // 12 panels
const PAD_TOP = 75, PAD_BOTTOM = 70, PAD_LEFT = 30, PAD_RIGHT = 30;
const GUTTER_X = 18, GUTTER_Y = 30;

export default async function trendSmallMultiples({ state, groups, signal }) {
  clearGroups(groups, ["multiples"]);
  clearNarration();
  hideCallout();
  showModeSwitch(false);

  // Pick the 12 countries with the largest absolute preterm burden
  // (count, not rate — these are the countries where progress matters most).
  const top = state.countries.slice()
    .sort((a, b) => b.ptb_count_2020 - a.ptb_count_2020)
    .slice(0, TOP_N);

  const totalBurden = d3.sum(top, (c) => c.ptb_count_2020);
  const allBurden   = d3.sum(state.countries, (c) => c.ptb_count_2020);
  const burdenShare = Math.round((totalBurden / allBurden) * 100);

  setSection({
    title: `The lost decade, country by country`,
    body: `
      The <strong>12 countries</strong> in Africa with the largest preterm
      burden in 2020 — together accounting for
      <strong>${burdenShare}%</strong> of all African preterm births.
      <br/><br/>
      Each panel plots the country's preterm birth rate every year from
      <strong>2010</strong> to <strong>2020</strong>. The amber dashed line
      marks the high-income reference (≈${HIC_REFERENCE_RATE}%).
      <br/><br/>
      Look at the lines. Almost every one is <em>flat</em>. A decade of
      programmatic investment, dozens of new clinical guidelines, and the
      rates of preterm birth in the countries with the largest burdens didn't
      meaningfully move.
      <br/><br/>
      <em style="color:#888;">Hover any panel to see that country's full
      2010 vs 2020 profile.</em>
    `,
  });

  if (signal.aborted) return;

  const g = groups.multiples.style("opacity", 1);
  g.selectAll("*").remove();

  const usableW = WIDTH - PAD_LEFT - PAD_RIGHT;
  const usableH = HEIGHT - PAD_TOP - PAD_BOTTOM;
  const panelW = (usableW - (COLS - 1) * GUTTER_X) / COLS;
  const panelH = (usableH - (ROWS - 1) * GUTTER_Y) / ROWS;

  // Shared y-domain across panels — emphasises the relative gap from the HIC reference.
  const yMax = d3.max(top, (d) => Math.max(d.ptb_rate_2010, d.ptb_rate_2020)) * 1.15;
  const yMin = Math.min(HIC_REFERENCE_RATE - 1, d3.min(top, (d) => d.ptb_rate_2020) - 0.5);

  const x = d3.scaleLinear().domain([BASE_YEAR, TARGET_YEAR]).range([8, panelW - 12]);

  g.append("text").attr("x", WIDTH / 2).attr("y", 28).attr("text-anchor", "middle")
    .style("font", "400 16px 'Oswald',system-ui,sans-serif").style("fill", "#242852")
    .text("Preterm birth rate trajectories: 2010 → 2020");

  top.forEach((d, i) => {
    const col = i % COLS, row = Math.floor(i / COLS);
    const px = PAD_LEFT + col * (panelW + GUTTER_X);
    const py = PAD_TOP + row * (panelH + GUTTER_Y);

    const panel = g.append("g")
      .attr("class", "panel")
      .attr("transform", `translate(${px},${py})`)
      .style("cursor", "pointer")
      .on("mouseover", () => updateCallout(d))
      .on("mouseout", hideCallout);

    const y = d3.scaleLinear().domain([yMin, yMax]).range([panelH - 14, 4]);

    panel.append("rect").attr("x", 0).attr("y", 0)
      .attr("width", panelW).attr("height", panelH)
      .attr("fill", "#fafaf6").attr("stroke", "#eee").attr("stroke-width", 0.6).attr("rx", 3);

    // HIC reference line.
    if (HIC_REFERENCE_RATE >= yMin && HIC_REFERENCE_RATE <= yMax) {
      panel.append("line")
        .attr("x1", 0).attr("x2", panelW)
        .attr("y1", y(HIC_REFERENCE_RATE)).attr("y2", y(HIC_REFERENCE_RATE))
        .attr("stroke", "#F8A623").attr("stroke-width", 1)
        .attr("stroke-dasharray", "3 3").attr("opacity", 0.7);
    }

    // Country name.
    panel.append("text").attr("x", 8).attr("y", 14)
      .style("font", "600 12px 'Open Sans',system-ui,sans-serif").style("fill", "#242852")
      .text(d.name.length > 18 ? d.name.slice(0, 16) + "…" : d.name);

    // 2020 value (top-right).
    panel.append("text").attr("x", panelW - 8).attr("y", 14)
      .attr("text-anchor", "end")
      .style("font", "600 12px 'Open Sans',system-ui,sans-serif").style("fill", "#bc4749")
      .text(d.ptb_rate_2020.toFixed(1) + "%");

    // Trajectory line.
    const obs = (seriesByIso.get(d.iso3) ?? [])
      .filter((p) => p.year >= BASE_YEAR && p.year <= TARGET_YEAR);
    if (obs.length > 1) {
      const line = d3.line().x((p) => x(p.year)).y((p) => y(p.rate));
      panel.append("path").datum(obs)
        .attr("fill", "none").attr("stroke", "#242852").attr("stroke-width", 1.8)
        .attr("d", line)
        .attr("stroke-dasharray", function () { return this.getTotalLength(); })
        .attr("stroke-dashoffset", function () { return this.getTotalLength(); })
        .transition().delay(150 + i * 60).duration(900)
        .attr("stroke-dashoffset", 0);

      // Endpoint dot.
      const last = obs[obs.length - 1];
      panel.append("circle")
        .attr("cx", x(last.year)).attr("cy", y(last.rate))
        .attr("r", 0).attr("fill", "#bc4749")
        .transition().delay(1050 + i * 60).duration(300).attr("r", 3);
    }

    // X-axis labels.
    [2010, 2015, 2020].forEach((yr) => {
      panel.append("text").attr("x", x(yr)).attr("y", panelH - 2)
        .attr("text-anchor", yr === 2020 ? "end" : (yr === 2010 ? "start" : "middle"))
        .style("font", "9px 'Open Sans',system-ui,sans-serif").style("fill", "#888")
        .text(yr);
    });
  });

  g.append("text").attr("x", WIDTH / 2).attr("y", HEIGHT - 20)
    .attr("text-anchor", "middle")
    .style("font", "11px 'Open Sans',system-ui,sans-serif").style("fill", "#888")
    .text(`Amber line = high-income reference (≈${HIC_REFERENCE_RATE}%). Source: Ohuma et al., The Lancet 2023.`);
}
