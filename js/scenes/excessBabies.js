// Scene 6 — the gap, in babies.
// For each African country, compute "excess" preterm births in 2020 = the
// number of preterm babies above what the high-income reference rate (8%)
// would have produced for the same livebirth cohort. Render as dot-towers:
// 1 dot = 5,000 excess babies.

import {
  clearGroups, clearNarration, hideCallout, setSection,
  showModeSwitch, updateCallout,
} from "../helpers.js";
import { WIDTH, HEIGHT, HIC_REFERENCE_RATE } from "../main.js";

const PAD_LEFT = 60, PAD_RIGHT = 60, PAD_TOP = 110, PAD_BOTTOM = 80;
const DOTS_PER = 5000;             // 1 dot = 5,000 excess preterm babies
const MAX_COUNTRIES = 20;

export default async function excessBabies({ state, groups, signal }) {
  clearGroups(groups, ["tower"]);
  clearNarration();
  hideCallout();
  showModeSwitch(false);

  // excess = livebirths_2020 * (ptb_rate_2020 - HIC_ref) / 100, floored at 0
  const enriched = state.countries.map((c) => ({
    ...c,
    excess: Math.max(0, Math.round(c.livebirths_2020 * (c.ptb_rate_2020 - HIC_REFERENCE_RATE) / 100)),
  })).sort((a, b) => b.excess - a.excess);

  const top = enriched.slice(0, MAX_COUNTRIES);
  const totalExcess = d3.sum(enriched, (c) => c.excess);
  const topShare = Math.round(d3.sum(top.slice(0, 5), (c) => c.excess) / totalExcess * 100);

  setSection({
    title: "The gap, in babies",
    body: `
      If every African country ran its 2020 preterm rate at the high-income
      reference (<strong>${HIC_REFERENCE_RATE}%</strong>), there would have been
      about <strong>${(totalExcess / 1e6).toFixed(2)} million</strong> fewer
      preterm babies that year alone.
      <br/><br/>
      Each dot is <strong>${(DOTS_PER / 1000)}K</strong> "excess" preterm babies
      — the gap between observed and reference rates, applied to each country's
      livebirth cohort. <strong>${top[0].name}</strong> is the tallest tower
      (<strong>${(top[0].excess / 1000).toFixed(0)}K</strong> per year).
      <br/><br/>
      The top <strong>5</strong> countries account for about
      <strong>${topShare}%</strong> of the continent-wide gap.
      <br/><br/>
      <em style="color:#888;">Hover any tower for the country's full profile.</em>
    `,
  });

  if (signal.aborted) return;

  const g = groups.tower.style("opacity", 1);
  g.selectAll("*").remove();

  // Header
  g.append("text").attr("x", WIDTH / 2).attr("y", 50).attr("text-anchor", "middle")
    .style("font", "300 22px 'Oswald',system-ui,sans-serif").style("fill", "#242852")
    .text(`Excess preterm births: how far above ${HIC_REFERENCE_RATE}%?`);
  g.append("text").attr("x", WIDTH / 2).attr("y", 76).attr("text-anchor", "middle")
    .style("font", "12px 'Open Sans',system-ui,sans-serif").style("fill", "#888")
    .text(`Each dot = ${(DOTS_PER / 1000)}K extra preterm babies per year (vs high-income reference)`);

  const slotW = (WIDTH - PAD_LEFT - PAD_RIGHT) / top.length;
  const yBase = HEIGHT - PAD_BOTTOM;
  const dotR = 3.5;
  const dotSpacing = 8;
  const maxDots = Math.ceil(top[0].excess / DOTS_PER);
  const towerH = yBase - PAD_TOP;
  const actualDotSpacing = Math.min(dotSpacing, towerH / Math.max(maxDots, 1));

  top.forEach((c, idx) => {
    const dots = Math.round(c.excess / DOTS_PER);
    const cx = PAD_LEFT + slotW * idx + slotW / 2;

    const tower = g.append("g")
      .attr("class", "tower")
      .style("cursor", "pointer")
      .on("mouseover", () => {
        updateCallout(c);
        d3.selectAll(".tower").style("opacity", 0.3);
        tower.style("opacity", 1);
      })
      .on("mouseout", () => {
        hideCallout();
        d3.selectAll(".tower").style("opacity", 1);
      });

    // Country label below tower (rotated for fit).
    tower.append("text")
      .attr("x", 0).attr("y", 0)
      .attr("transform", `translate(${cx},${yBase + 14}) rotate(-50)`)
      .attr("text-anchor", "end")
      .style("font", "10px 'Open Sans',system-ui,sans-serif").style("fill", "#444")
      .text(c.name);

    // Value above tower.
    tower.append("text")
      .attr("x", cx).attr("y", yBase - actualDotSpacing * dots - 8)
      .attr("text-anchor", "middle")
      .style("font", "600 10px 'Open Sans',system-ui,sans-serif").style("fill", "#bc4749")
      .text(`${(c.excess / 1000).toFixed(0)}K`)
      .style("opacity", 0)
      .transition().delay(900 + idx * 30).duration(400).style("opacity", 1);

    // Dots.
    for (let i = 0; i < dots; i++) {
      tower.append("circle")
        .attr("cx", cx)
        .attr("cy", yBase)
        .attr("r", 0)
        .attr("fill", "#bc4749").attr("fill-opacity", 0.85)
        .transition().delay(idx * 30 + i * 12).duration(300)
        .attr("cy", yBase - (i + 1) * actualDotSpacing)
        .attr("r", dotR);
    }
  });

  // Footer
  g.append("text").attr("x", WIDTH / 2).attr("y", HEIGHT - 18)
    .attr("text-anchor", "middle")
    .style("font", "11px 'Open Sans',system-ui,sans-serif").style("fill", "#888")
    .text(`Excess = livebirths × (country PTB rate − ${HIC_REFERENCE_RATE}%). Showing top ${top.length} contributors.`);
}
