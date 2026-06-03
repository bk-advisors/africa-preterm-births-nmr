// Scene 6 : the gap, as a waffle.
// 4.4M preterm babies in Africa in 2020 = one giant waffle, 1 square = 5,000.
// The waffle is partitioned visually into:
//   * the share that would have happened at the high-income reference rate
//     (~8% PTB applied to actual livebirths) : coloured navy,
//   * the EXCESS share (above HIC ref) : coloured red.
// Beneath: a stacked horizontal bar split by sub-region to show which parts
// of Africa contribute most to the excess.

import {
  clearGroups, clearNarration, hideCallout, setSection,
  showModeSwitch, updateCallout,
} from "../helpers.js";
import { WIDTH, HEIGHT, HIC_REFERENCE_RATE } from "../main.js";

const PAD_TOP = 100, PAD_BOTTOM = 80, PAD_LEFT = 40, PAD_RIGHT = 40;
const SQUARE_VAL = 5000;        // each cell = 5,000 babies
const SQUARE_SIZE = 14;
const SQUARE_GAP = 2;

// Categorical palette for sub-regions : DELIBERATELY avoids navy and red so
// the sub-region bar cannot be confused with the waffle's baseline/excess key.
const SUBREGION_COLORS = {
  "Western Africa":  "#7a3c8e",  // purple
  "Eastern Africa":  "#2b8a8a",  // teal
  "Middle Africa":   "#b26f00",  // dark amber
  "Northern Africa": "#4a6d8a",  // slate
  "Southern Africa": "#3E9B6E",  // forest green
};

export default async function excessBabies({ state, groups, signal }) {
  clearGroups(groups, ["tower"]);
  clearNarration();
  hideCallout();
  showModeSwitch(false);

  const totalCount = d3.sum(state.countries, (c) => c.ptb_count_2020);
  const counterfactual = d3.sum(state.countries, (c) =>
    c.livebirths_2020 * HIC_REFERENCE_RATE / 100);
  const excess = Math.max(0, totalCount - counterfactual);

  const bySub = d3.rollups(
    state.countries,
    (rows) => ({
      total:   d3.sum(rows, (r) => r.ptb_count_2020),
      excess:  d3.sum(rows, (r) => Math.max(0, r.livebirths_2020 * (r.ptb_rate_2020 - HIC_REFERENCE_RATE) / 100)),
    }),
    (d) => d.subregion,
  ).sort((a, b) => b[1].excess - a[1].excess);

  setSection({
    title: "The gap, as a waffle",
    body: `
      Each square below is <strong>${(SQUARE_VAL/1000)}K</strong> preterm
      babies. Together they represent the
      <strong>${(totalCount/1e6).toFixed(2)} million</strong> babies born too
      early across Africa in 2020.
      <br/><br/>
      The <span style="color:#005CB9;font-weight:600;">navy</span> squares are
      the share you would still see if every country ran its preterm rate at
      the high-income reference of about ${HIC_REFERENCE_RATE}%. That works
      out to roughly <strong>${(counterfactual/1e6).toFixed(2)}M</strong>
      babies.
      <br/><br/>
      The <span style="color:#bc4749;font-weight:600;">red</span> squares are
      the excess: about <strong>${(excess/1000).toFixed(0)}K</strong> babies
      a year who would not have arrived early under the reference rate.
      <br/><br/>
      The bar below splits the excess by sub-region.
      <strong>${bySub[0][0]}</strong> contributes the largest share.
      <br/><br/>
      <em style="color:#888;">Hover any sub-region in the bar to see its share.</em>
    `,
  });

  if (signal.aborted) return;

  const g = groups.tower.style("opacity", 1);
  g.selectAll("*").remove();

  // Header
  g.append("text").attr("x", WIDTH / 2).attr("y", 42).attr("text-anchor", "middle")
    .style("font", "300 22px 'Oswald',system-ui,sans-serif").style("fill", "#242852")
    .text(`Africa's preterm waffle, 2020`);
  g.append("text").attr("x", WIDTH / 2).attr("y", 66).attr("text-anchor", "middle")
    .style("font", "12px 'Open Sans',system-ui,sans-serif").style("fill", "#888")
    .text(`Each square = ${(SQUARE_VAL/1000)}K preterm births`);

  // ---- Waffle ----
  const totalSquares = Math.round(totalCount / SQUARE_VAL);
  const excessSquares = Math.round(excess / SQUARE_VAL);
  const baselineSquares = totalSquares - excessSquares;

  const usableW = WIDTH - PAD_LEFT - PAD_RIGHT;
  const cols = Math.floor(usableW / (SQUARE_SIZE + SQUARE_GAP));
  const rows = Math.ceil(totalSquares / cols);

  const waffleH = rows * (SQUARE_SIZE + SQUARE_GAP);
  const wY = PAD_TOP;

  // Build square positions (top-down, left-to-right).
  for (let i = 0; i < totalSquares; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const isExcess = i >= baselineSquares;
    g.append("rect")
      .attr("x", PAD_LEFT + col * (SQUARE_SIZE + SQUARE_GAP))
      .attr("y", wY + row * (SQUARE_SIZE + SQUARE_GAP))
      .attr("width", SQUARE_SIZE).attr("height", SQUARE_SIZE)
      .attr("rx", 2)
      .attr("fill", isExcess ? "#bc4749" : "#005CB9")
      .attr("opacity", 0)
      .transition().duration(280).delay(i * 4)
      .attr("opacity", isExcess ? 0.92 : 0.78);
  }

  // Counts overlay on the right edge of the waffle.
  g.append("text").attr("x", PAD_LEFT + cols * (SQUARE_SIZE + SQUARE_GAP) + 14)
    .attr("y", wY + 14)
    .style("font", "600 12px 'Open Sans',system-ui,sans-serif").style("fill", "#005CB9")
    .text(`${(counterfactual/1e6).toFixed(2)}M at HIC reference`)
    .style("opacity", 0).transition().delay(800).duration(400).style("opacity", 1);

  g.append("text").attr("x", PAD_LEFT + cols * (SQUARE_SIZE + SQUARE_GAP) + 14)
    .attr("y", wY + 32)
    .style("font", "600 12px 'Open Sans',system-ui,sans-serif").style("fill", "#bc4749")
    .text(`+${(excess/1000).toFixed(0)}K excess`)
    .style("opacity", 0).transition().delay(900).duration(400).style("opacity", 1);

  g.append("text").attr("x", PAD_LEFT + cols * (SQUARE_SIZE + SQUARE_GAP) + 14)
    .attr("y", wY + 50)
    .style("font", "10px 'Open Sans',system-ui,sans-serif").style("fill", "#888")
    .text("= preterm babies per year")
    .style("opacity", 0).transition().delay(1000).duration(400).style("opacity", 1);

  // ---- Sub-region bar (separated from the waffle with a divider + header) ----
  const dividerY    = wY + waffleH + 24;
  const headerY     = dividerY + 22;
  const subheadY    = headerY + 14;
  const labelOffsetY = subheadY + 22;     // band labels sit clearly BELOW the subhead
  const barY        = labelOffsetY + 12;  // …and the bar sits below the labels
  const barH = 20;
  const totalExcess = d3.sum(bySub, ([, v]) => v.excess);
  const barW = WIDTH - PAD_LEFT - PAD_RIGHT;

  // Visual divider : makes it obvious this is a separate chart.
  g.append("line")
    .attr("x1", PAD_LEFT).attr("x2", WIDTH - PAD_RIGHT)
    .attr("y1", dividerY).attr("y2", dividerY)
    .attr("stroke", "#E5E0D6").attr("stroke-width", 1);

  // Bold header that makes the relationship to the red squares explicit.
  g.append("text").attr("x", PAD_LEFT).attr("y", headerY)
    .style("font", "600 14px 'Oswald',system-ui,sans-serif").style("fill", "#242852")
    .text(`Where the red comes from: excess preterm by sub-region`);
  g.append("text").attr("x", PAD_LEFT).attr("y", subheadY)
    .style("font", "11px 'Open Sans',system-ui,sans-serif").style("fill", "#888")
    .text(`Total excess across Africa: ${(totalExcess/1000).toFixed(0)}K per year. Width of each band = its share.`);

  // Compute geometry first so the labels can be positioned alongside the segments.
  const segments = [];
  let cursor = PAD_LEFT;
  bySub.forEach(([sub, v]) => {
    const w = (v.excess / totalExcess) * barW;
    segments.push({ sub, value: v.excess, share: v.excess / totalExcess, x: cursor, w });
    cursor += w;
  });

  // Draw segment rectangles.
  segments.forEach((seg, i) => {
    const color = SUBREGION_COLORS[seg.sub] ?? "#888";
    g.append("rect")
      .attr("x", seg.x).attr("y", barY)
      .attr("width", 0).attr("height", barH)
      .attr("fill", color)
      .attr("opacity", 0.92)
      .transition().duration(700).delay(1200 + i * 100)
      .attr("width", seg.w);
  });

  // Per-segment labels ABOVE the bar with leader lines for narrow segments.
  // Build positions then nudge so adjacent labels don't overlap.
  const labelPositions = segments.map((seg) => ({
    seg,
    x: seg.x + seg.w / 2,
    text: `${seg.sub} · ${Math.round(seg.share * 100)}%`,
  }));

  // Approx character width at 11px Open Sans ≈ 6.2px; ensure neighbours don't crash.
  const estWidth = (s) => s.length * 6.2;
  for (let i = 1; i < labelPositions.length; i++) {
    const prev = labelPositions[i - 1];
    const minX = prev.x + estWidth(prev.text) / 2 + 8 + estWidth(labelPositions[i].text) / 2;
    if (labelPositions[i].x < minX) labelPositions[i].x = minX;
  }

  labelPositions.forEach((lp, i) => {
    const color = SUBREGION_COLORS[lp.seg.sub] ?? "#444";
    const naturalX = lp.seg.x + lp.seg.w / 2;
    const displaced = Math.abs(lp.x - naturalX) > 1;

    if (displaced) {
      g.append("line")
        .attr("x1", naturalX).attr("y1", barY - 2)
        .attr("x2", lp.x).attr("y2", labelOffsetY + 4)
        .attr("stroke", color).attr("stroke-width", 0.6)
        .attr("opacity", 0)
        .transition().delay(1900 + i * 100).duration(300).attr("opacity", 0.6);
    }

    g.append("text")
      .attr("x", lp.x).attr("y", labelOffsetY)
      .attr("text-anchor", "middle")
      .style("font", "600 11px 'Open Sans',system-ui,sans-serif")
      .style("fill", color)
      .text(lp.text)
      .style("opacity", 0)
      .transition().delay(1900 + i * 100).duration(400).style("opacity", 1);

    // Absolute count below the bar (small).
    g.append("text")
      .attr("x", naturalX).attr("y", barY + barH + 12)
      .attr("text-anchor", "middle")
      .style("font", "10px 'Open Sans',system-ui,sans-serif").style("fill", "#666")
      .text(`${(lp.seg.value / 1000).toFixed(0)}K`)
      .style("opacity", 0)
      .transition().delay(2000 + i * 100).duration(400).style("opacity", 1);
  });

  // Footer.
  g.append("text").attr("x", WIDTH / 2).attr("y", HEIGHT - 18)
    .attr("text-anchor", "middle")
    .style("font", "11px 'Open Sans',system-ui,sans-serif").style("fill", "#888")
    .text(`Counterfactual: every country's livebirths × ${HIC_REFERENCE_RATE}% (high-income reference rate).`);
}

