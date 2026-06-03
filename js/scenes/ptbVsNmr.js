// Scene 5 — scatter: preterm birth rate (x) vs neonatal mortality rate (y),
// bubble size = total preterm babies in 2020, color = SDG 3.2 status.
// Reveals: countries that have driven NMR down despite high PTB (good care),
// and countries where both burdens compound.

import {
  clearGroups, clearNarration, hideCallout, setSection,
  showModeSwitch, updateCallout,
} from "../helpers.js";
import { WIDTH, HEIGHT, SDG_NMR_TARGET, HIC_REFERENCE_RATE } from "../main.js";

const PAD_LEFT = 70, PAD_RIGHT = 70, PAD_TOP = 110, PAD_BOTTOM = 80;

export default async function ptbVsNmr({ state, groups, signal }) {
  clearGroups(groups, ["scatter"]);
  clearNarration();
  hideCallout();
  showModeSwitch(false);

  const onSdg = state.countries.filter((c) => c.meets_sdg_nmr_2020);
  const highPtbLowNmr = state.countries.filter(
    (c) => c.ptb_rate_2020 > 10 && c.nmr_2020 < 20,
  );
  const compoundBurden = state.countries.filter(
    (c) => c.ptb_rate_2020 > 10 && c.nmr_2020 > 30,
  );

  setSection({
    title: "Preterm rate vs neonatal deaths",
    body: `
      Every African country, one bubble. <strong>X-axis</strong>: preterm birth
      rate. <strong>Y-axis</strong>: neonatal deaths per 1,000 livebirths.
      Bubble size: number of preterm babies in 2020.
      <br/><br/>
      The amber line at <strong>NMR ${SDG_NMR_TARGET}</strong> is the SDG 3.2
      target. Only <strong>${onSdg.length}</strong> African countries sit
      at or below it.
      <br/><br/>
      Bottom-right is the interesting zone: high preterm rate, lower neonatal
      mortality — countries that have built decent care for the babies that
      arrive, even though prevention is still failing.
      Top-right is the crisis zone:
      <strong>${compoundBurden.length}</strong> countries combine high preterm
      with high neonatal mortality.
      <br/><br/>
      <em style="color:#888;">Hover any country for its full profile.</em>
    `,
  });

  if (signal.aborted) return;

  const g = groups.scatter.style("opacity", 1);
  g.selectAll("*").remove();

  // Header
  g.append("text").attr("x", WIDTH / 2).attr("y", 38).attr("text-anchor", "middle")
    .style("font", "300 22px 'Oswald',system-ui,sans-serif").style("fill", "#242852")
    .text("Preterm birth rate vs neonatal mortality (2020)");
  g.append("text").attr("x", WIDTH / 2).attr("y", 62).attr("text-anchor", "middle")
    .style("font", "12px 'Open Sans',system-ui,sans-serif").style("fill", "#888")
    .text("Each circle is one of 54 African countries · bubble size = annual preterm births");

  const xExtent = d3.extent(state.countries, (c) => c.ptb_rate_2020);
  const yExtent = d3.extent(state.countries, (c) => c.nmr_2020);

  const x = d3.scaleLinear()
    .domain([Math.min(xExtent[0], 5) - 0.5, xExtent[1] + 0.5])
    .range([PAD_LEFT, WIDTH - PAD_RIGHT]);
  const y = d3.scaleLinear()
    .domain([0, Math.max(yExtent[1] + 2, 45)])
    .range([HEIGHT - PAD_BOTTOM, PAD_TOP]);

  const rScale = d3.scaleSqrt()
    .domain([0, d3.max(state.countries, (c) => c.ptb_count_2020)])
    .range([3, 30]);

  // ---- Axes ----
  // Y gridlines.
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
  // Y title
  g.append("text").attr("x", PAD_LEFT - 50).attr("y", HEIGHT / 2)
    .attr("transform", `rotate(-90, ${PAD_LEFT - 50}, ${HEIGHT / 2})`)
    .attr("text-anchor", "middle")
    .style("font", "12px 'Oswald',system-ui,sans-serif").style("fill", "#888")
    .text("Neonatal mortality rate (per 1,000 livebirths) →");

  // X ticks.
  [6, 8, 10, 12, 14].forEach((t) => {
    g.append("text").attr("x", x(t)).attr("y", HEIGHT - PAD_BOTTOM + 16)
      .attr("text-anchor", "middle")
      .style("font", "10px 'Open Sans',system-ui,sans-serif").style("fill", "#888")
      .text(t + "%");
  });
  g.append("text").attr("x", WIDTH / 2).attr("y", HEIGHT - PAD_BOTTOM + 38)
    .attr("text-anchor", "middle")
    .style("font", "12px 'Oswald',system-ui,sans-serif").style("fill", "#888")
    .text("Preterm birth rate (% of livebirths) →");

  // SDG 3.2 horizontal line.
  g.append("line").attr("class", "target-line")
    .attr("x1", PAD_LEFT).attr("x2", WIDTH - PAD_RIGHT)
    .attr("y1", y(SDG_NMR_TARGET)).attr("y2", y(SDG_NMR_TARGET))
    .attr("stroke", "#F8A623").attr("stroke-width", 1.8)
    .attr("stroke-dasharray", "5 3")
    .attr("opacity", 0)
    .transition().delay(400).duration(500).attr("opacity", 1);
  g.append("text")
    .attr("x", WIDTH - PAD_RIGHT - 4).attr("y", y(SDG_NMR_TARGET) - 4)
    .attr("text-anchor", "end")
    .style("font", "600 11px 'Open Sans',system-ui,sans-serif").style("fill", "#F8A623")
    .text(`SDG 3.2 target — NMR ≤ ${SDG_NMR_TARGET}`)
    .style("opacity", 0)
    .transition().delay(500).duration(400).style("opacity", 1);

  // High-income PTB reference (vertical).
  g.append("line")
    .attr("x1", x(HIC_REFERENCE_RATE)).attr("x2", x(HIC_REFERENCE_RATE))
    .attr("y1", PAD_TOP).attr("y2", HEIGHT - PAD_BOTTOM)
    .attr("stroke", "#aaa").attr("stroke-width", 0.8)
    .attr("stroke-dasharray", "2 4")
    .attr("opacity", 0)
    .transition().delay(500).duration(400).attr("opacity", 0.6);
  g.append("text")
    .attr("x", x(HIC_REFERENCE_RATE) + 4).attr("y", PAD_TOP + 12)
    .style("font", "10px 'Open Sans',system-ui,sans-serif").style("fill", "#888")
    .text(`HIC ref. (${HIC_REFERENCE_RATE}%)`)
    .style("opacity", 0)
    .transition().delay(600).duration(400).style("opacity", 1);

  // ---- Bubbles ----
  const bubbles = g.selectAll("g.bubble").data(state.countries, (d) => d.iso3)
    .enter().append("g")
    .attr("class", "bubble")
    .attr("transform", (d) => `translate(${x(d.ptb_rate_2020)},${y(d.nmr_2020)})`);

  bubbles.append("circle")
    .attr("r", 0)
    .attr("fill", (d) => d.meets_sdg_nmr_2020 ? "#005CB9" : "#bc4749")
    .attr("fill-opacity", 0.55)
    .attr("stroke", (d) => d.meets_sdg_nmr_2020 ? "#005CB9" : "#bc4749")
    .attr("stroke-width", 1.2)
    .style("cursor", "pointer")
    .on("mouseover", (_e, d) => {
      updateCallout(d);
      bubbles.selectAll("circle").attr("fill-opacity", (dd) => dd.iso3 === d.iso3 ? 0.85 : 0.18);
    })
    .on("mouseout", () => {
      hideCallout();
      bubbles.selectAll("circle").attr("fill-opacity", 0.55);
    })
    .transition().duration(900).delay((_d, i) => i * 18)
    .attr("r", (d) => rScale(d.ptb_count_2020));

  // Label the top 3 biggest bubbles (highest absolute counts).
  const labeled = state.countries.slice()
    .sort((a, b) => b.ptb_count_2020 - a.ptb_count_2020)
    .slice(0, 5);
  labeled.forEach((d) => {
    g.append("text")
      .attr("x", x(d.ptb_rate_2020))
      .attr("y", y(d.nmr_2020) - rScale(d.ptb_count_2020) - 4)
      .attr("text-anchor", "middle")
      .style("font", "600 11px 'Open Sans',system-ui,sans-serif").style("fill", "#242852")
      .text(d.name)
      .style("opacity", 0)
      .transition().delay(1500).duration(500).style("opacity", 1);
  });

  // Legend bottom-right.
  const lx = WIDTH - PAD_RIGHT - 130, ly = HEIGHT - PAD_BOTTOM - 88;
  g.append("text").attr("x", lx).attr("y", ly)
    .style("font", "600 11px 'Open Sans',system-ui,sans-serif").style("fill", "#242852")
    .text("Status");
  g.append("circle").attr("cx", lx + 6).attr("cy", ly + 14).attr("r", 6)
    .attr("fill", "#005CB9").attr("fill-opacity", 0.55).attr("stroke", "#005CB9");
  g.append("text").attr("x", lx + 18).attr("y", ly + 18)
    .style("font", "11px 'Open Sans',system-ui,sans-serif").style("fill", "#444")
    .text("Meets SDG 3.2");
  g.append("circle").attr("cx", lx + 6).attr("cy", ly + 32).attr("r", 6)
    .attr("fill", "#bc4749").attr("fill-opacity", 0.55).attr("stroke", "#bc4749");
  g.append("text").attr("x", lx + 18).attr("y", ly + 36)
    .style("font", "11px 'Open Sans',system-ui,sans-serif").style("fill", "#444")
    .text("Off track");
}
