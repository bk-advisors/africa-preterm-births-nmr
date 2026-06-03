// Scene 5 : connected scatter in PTB × NMR space.
// Each country has TWO points (2010 + 2020), connected by an arrow showing
// how it moved across the decade. Because PTB barely moved while NMR fell,
// almost every arrow points STRAIGHT DOWN : vertical motion = treatment
// progress without prevention progress.

import {
  clearGroups, clearNarration, hideCallout, setSection,
  showModeSwitch, updateCallout,
} from "../helpers.js";
import { WIDTH, HEIGHT, SDG_NMR_TARGET, HIC_REFERENCE_RATE } from "../main.js";

const PAD_LEFT = 80, PAD_RIGHT = 70, PAD_TOP = 110, PAD_BOTTOM = 80;

export default async function ptbVsNmr({ state, groups, signal }) {
  clearGroups(groups, ["scatter"]);
  clearNarration();
  hideCallout();
  showModeSwitch(false);

  const verticalMovers = state.countries.filter(
    (c) => Math.abs(c.ptb_change) < 0.5 && c.nmr_change < -2,
  );

  setSection({
    title: "How each country moved",
    body: `
      Every African country is plotted twice: at its <strong>2010</strong>
      coordinates and at its <strong>2020</strong> coordinates, joined by an
      arrow. X is the preterm birth rate; Y is the neonatal mortality rate.
      <br/><br/>
      Almost all the arrows point
      <span style="color:#005CB9;font-weight:600;">straight down</span>: the
      same preterm rate, a meaningfully lower neonatal mortality rate.
      <strong>${verticalMovers.length}</strong> countries fit that pattern.
      Care for babies after they arrive got better; the rate at which they
      arrive early did not.
      <br/><br/>
      The amber horizontal line at NMR <strong>${SDG_NMR_TARGET}</strong> is
      the SDG 3.2 target. The amber vertical line at preterm rate
      <strong>${HIC_REFERENCE_RATE}%</strong> is the high-income reference.
      Most arrows sit to the right of one line and above the other.
      <br/><br/>
      <em style="color:#888;">Hover any country's arrow to see its full profile.</em>
    `,
  });

  if (signal.aborted) return;

  const g = groups.scatter.style("opacity", 1);
  g.selectAll("*").remove();

  // Header
  g.append("text").attr("x", WIDTH / 2).attr("y", 38).attr("text-anchor", "middle")
    .style("font", "300 22px 'Oswald',system-ui,sans-serif").style("fill", "#242852")
    .text("How each country moved, 2010 → 2020");
  g.append("text").attr("x", WIDTH / 2).attr("y", 60).attr("text-anchor", "middle")
    .style("font", "12px 'Open Sans',system-ui,sans-serif").style("fill", "#888")
    .text("Arrow = trajectory in preterm × neonatal mortality space");

  // Scales.
  const xExtent = d3.extent(state.countries.flatMap((c) => [c.ptb_rate_2010, c.ptb_rate_2020]));
  const yExtent = d3.extent(state.countries.flatMap((c) => [c.nmr_2010, c.nmr_2020]));

  const x = d3.scaleLinear()
    .domain([Math.min(xExtent[0], 5) - 0.5, xExtent[1] + 0.5])
    .range([PAD_LEFT, WIDTH - PAD_RIGHT]);
  const y = d3.scaleLinear()
    .domain([0, Math.max(yExtent[1] + 2, 50)])
    .range([HEIGHT - PAD_BOTTOM, PAD_TOP]);

  // Arrow marker definitions.
  const defs = g.append("defs");
  ["#005CB9", "#bc4749", "#888"].forEach((c, i) => {
    defs.append("marker")
      .attr("id", `arrow-${i}`)
      .attr("viewBox", "0 -5 10 10")
      .attr("refX", 8).attr("refY", 0)
      .attr("markerWidth", 6).attr("markerHeight", 6)
      .attr("orient", "auto")
      .append("path")
      .attr("d", "M0,-5L10,0L0,5")
      .attr("fill", c);
  });

  // Grid + axes.
  y.ticks(5).forEach((t) => {
    g.append("line")
      .attr("x1", PAD_LEFT).attr("x2", WIDTH - PAD_RIGHT)
      .attr("y1", y(t)).attr("y2", y(t))
      .attr("stroke", "#eee").attr("stroke-width", 0.6);
    g.append("text").attr("x", PAD_LEFT - 8).attr("y", y(t) + 4)
      .attr("text-anchor", "end")
      .style("font", "10px 'Open Sans',system-ui,sans-serif").style("fill", "#888")
      .text(t);
  });

  [6, 8, 10, 12, 14].forEach((t) => {
    g.append("text").attr("x", x(t)).attr("y", HEIGHT - PAD_BOTTOM + 16)
      .attr("text-anchor", "middle")
      .style("font", "10px 'Open Sans',system-ui,sans-serif").style("fill", "#888")
      .text(t + "%");
  });

  // Axis titles.
  g.append("text").attr("x", WIDTH / 2).attr("y", HEIGHT - PAD_BOTTOM + 36)
    .attr("text-anchor", "middle")
    .style("font", "12px 'Oswald',system-ui,sans-serif").style("fill", "#888")
    .text("Preterm birth rate (% of livebirths) →");
  g.append("text").attr("x", 24).attr("y", HEIGHT / 2)
    .attr("transform", `rotate(-90, 24, ${HEIGHT / 2})`)
    .attr("text-anchor", "middle")
    .style("font", "12px 'Oswald',system-ui,sans-serif").style("fill", "#888")
    .text("Neonatal mortality (per 1,000 livebirths) →");

  // SDG 3.2 reference line.
  g.append("line").attr("class", "target-line")
    .attr("x1", PAD_LEFT).attr("x2", WIDTH - PAD_RIGHT)
    .attr("y1", y(SDG_NMR_TARGET)).attr("y2", y(SDG_NMR_TARGET))
    .attr("stroke", "#F8A623").attr("stroke-width", 1.6)
    .attr("stroke-dasharray", "5 3");
  g.append("text")
    .attr("x", WIDTH - PAD_RIGHT - 4).attr("y", y(SDG_NMR_TARGET) - 4)
    .attr("text-anchor", "end")
    .style("font", "600 11px 'Open Sans',system-ui,sans-serif").style("fill", "#F8A623")
    .text(`SDG 3.2: NMR ≤ ${SDG_NMR_TARGET}`);

  // HIC PTB reference line.
  g.append("line")
    .attr("x1", x(HIC_REFERENCE_RATE)).attr("x2", x(HIC_REFERENCE_RATE))
    .attr("y1", PAD_TOP).attr("y2", HEIGHT - PAD_BOTTOM)
    .attr("stroke", "#F8A623").attr("stroke-width", 1.4)
    .attr("stroke-dasharray", "5 3").attr("opacity", 0.85);
  g.append("text")
    .attr("x", x(HIC_REFERENCE_RATE) + 5).attr("y", PAD_TOP + 14)
    .style("font", "600 11px 'Open Sans',system-ui,sans-serif").style("fill", "#F8A623")
    .text(`HIC PTB ref ${HIC_REFERENCE_RATE}%`);

  // ---- Connected scatter: one group per country ----
  const arrowClass = (c) => {
    if (Math.abs(c.ptb_change) < 0.5 && c.nmr_change < -2) return 0;  // blue (improving NMR)
    if (c.ptb_change > 0.2 || c.nmr_change > 1) return 1;              // red (worsening)
    return 2;                                                          // grey
  };
  const colorByIdx = ["#005CB9", "#bc4749", "#888"];

  // Render in two passes so the colored ones sit on top.
  const ordered = state.countries.slice().sort((a, b) => arrowClass(a) - arrowClass(b));

  const arrows = g.selectAll("g.arrow").data(ordered, (d) => d.iso3)
    .enter().append("g").attr("class", "arrow")
    .style("cursor", "pointer")
    .on("mouseover", function (_e, d) {
      updateCallout(d);
      g.selectAll("g.arrow").style("opacity", (dd) => dd.iso3 === d.iso3 ? 1 : 0.18);
    })
    .on("mouseout", () => {
      hideCallout();
      g.selectAll("g.arrow").style("opacity", 1);
    });

  // 2010 dot (grey)
  arrows.append("circle")
    .attr("cx", (d) => x(d.ptb_rate_2010))
    .attr("cy", (d) => y(d.nmr_2010))
    .attr("r", 0)
    .attr("fill", "#B0B0B0")
    .transition().duration(400).delay((_d, i) => i * 12).attr("r", 2.5);

  // Arrow from 2010 → 2020.
  arrows.append("line")
    .attr("x1", (d) => x(d.ptb_rate_2010))
    .attr("y1", (d) => y(d.nmr_2010))
    .attr("x2", (d) => x(d.ptb_rate_2010))
    .attr("y2", (d) => y(d.nmr_2010))
    .attr("stroke", (d) => colorByIdx[arrowClass(d)])
    .attr("stroke-width", 1.4)
    .attr("opacity", 0.7)
    .attr("marker-end", (d) => `url(#arrow-${arrowClass(d)})`)
    .transition().duration(900).delay((_d, i) => 200 + i * 18)
    .attr("x2", (d) => x(d.ptb_rate_2020))
    .attr("y2", (d) => y(d.nmr_2020));

  // Label the most extreme arrows: largest abs(nmr_change) and the top countries by burden.
  const toLabel = new Set();
  state.countries.slice().sort((a, b) => Math.abs(b.nmr_change) - Math.abs(a.nmr_change))
    .slice(0, 4).forEach((c) => toLabel.add(c.iso3));
  state.countries.slice().sort((a, b) => b.ptb_count_2020 - a.ptb_count_2020)
    .slice(0, 4).forEach((c) => toLabel.add(c.iso3));

  // Anti-overlap: cluster labels into "left-side" (label to left of arrow) and
  // "right-side" (label to right), based on which side of the chart they live.
  // Within each side, sort by Y and push apart with leader lines.
  const labels = state.countries.filter((c) => toLabel.has(c.iso3)).map((c) => ({
    c,
    naturalX: x(c.ptb_rate_2020),
    naturalY: y(c.nmr_2020),
    side: x(c.ptb_rate_2020) > (PAD_LEFT + WIDTH - PAD_RIGHT) / 2 ? "left" : "right",
  }));

  const MIN_LABEL_GAP = 16;
  ["left", "right"].forEach((side) => {
    const group = labels.filter((l) => l.side === side).sort((a, b) => a.naturalY - b.naturalY);
    for (let i = 1; i < group.length; i++) {
      const prev = group[i - 1];
      const minY = prev.labelY != null ? prev.labelY + MIN_LABEL_GAP : prev.naturalY + MIN_LABEL_GAP;
      group[i].labelY = Math.max(group[i].naturalY, minY);
    }
    group.forEach((l) => { if (l.labelY == null) l.labelY = l.naturalY; });
  });

  labels.forEach((lbl, i) => {
    const labelX = lbl.side === "right" ? lbl.naturalX + 8 : lbl.naturalX - 8;
    const anchor = lbl.side === "right" ? "start" : "end";
    const displaced = Math.abs(lbl.labelY - lbl.naturalY) > 1;

    if (displaced) {
      g.append("line")
        .attr("x1", lbl.naturalX).attr("y1", lbl.naturalY)
        .attr("x2", labelX).attr("y2", lbl.labelY - 3)
        .attr("stroke", "#888").attr("stroke-width", 0.6)
        .attr("opacity", 0)
        .transition().delay(1500 + i * 80).duration(400).attr("opacity", 0.6);
    }

    g.append("text")
      .attr("x", labelX).attr("y", lbl.labelY + 3)
      .attr("text-anchor", anchor)
      .style("font", "600 10.5px 'Open Sans',system-ui,sans-serif").style("fill", "#242852")
      .text(lbl.c.name)
      .style("opacity", 0)
      .transition().delay(1500 + i * 80).duration(400).style("opacity", 1);
  });

  // Legend (top-right of plot area).
  const lx = WIDTH - PAD_RIGHT - 170, ly = PAD_TOP + 4;
  g.append("text").attr("x", lx).attr("y", ly)
    .style("font", "600 11px 'Open Sans',system-ui,sans-serif").style("fill", "#242852")
    .text("Arrow colour:");
  const items = [
    { c: "#005CB9", label: "PTB flat, NMR falling" },
    { c: "#bc4749", label: "Worsening on either" },
    { c: "#888",    label: "Modest movement" },
  ];
  items.forEach((it, i) => {
    g.append("line").attr("x1", lx).attr("x2", lx + 22)
      .attr("y1", ly + 14 + i * 14).attr("y2", ly + 14 + i * 14)
      .attr("stroke", it.c).attr("stroke-width", 2)
      .attr("marker-end", `url(#arrow-${items.indexOf(it)})`);
    g.append("text").attr("x", lx + 30).attr("y", ly + 18 + i * 14)
      .style("font", "10.5px 'Open Sans',system-ui,sans-serif").style("fill", "#444")
      .text(it.label);
  });
}
