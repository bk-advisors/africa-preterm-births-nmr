// Scene 2 — top-N countries ranked by 2020 preterm birth rate, with the
// high-income reference line (8%) and the global average (~10%) marked.

import {
  clearGroups, clearNarration, hideCallout, ptbColor, setSection,
  showModeSwitch, updateCallout,
} from "../helpers.js";
import { WIDTH, HEIGHT, HIC_REFERENCE_RATE } from "../main.js";

const PAD_LEFT = 220, PAD_RIGHT = 80, PAD_TOP = 60, PAD_BOTTOM = 60;
const TOP_N = 22;

export default async function topByPtb({ state, groups, signal }) {
  clearGroups(groups, ["bars"]);
  clearNarration();
  hideCallout();
  showModeSwitch(false);

  const top = state.countries.slice()
    .sort((a, b) => b.ptb_rate_2020 - a.ptb_rate_2020)
    .slice(0, TOP_N);

  setSection({
    title: `Top ${TOP_N} African countries by preterm birth rate (2020)`,
    body: `
      Countries ranked by the share of livebirths arriving before week 37, with
      the high-income reference (<span style="color:#F8A623;font-weight:600;">${HIC_REFERENCE_RATE}%</span>)
      marked in amber. Every bar to the right of the line is a country running
      hotter than the rich-world average.
      <br/><br/>
      <strong>${top[0].name}</strong> sits at the top
      (<strong>${top[0].ptb_rate_2020.toFixed(1)}%</strong> — nearly
      <strong>${(top[0].ptb_rate_2020 / HIC_REFERENCE_RATE).toFixed(1)}×</strong>
      the reference). Twelve countries cluster above 10%, the global average.
      <br/><br/>
      <em style="color:#888;">Hover any bar for the country's 2010 vs 2020
      profile and neonatal mortality context.</em>
    `,
  });

  if (signal.aborted) return;

  const g = groups.bars.style("opacity", 1);
  g.selectAll("*").remove();

  const maxRate = d3.max(top, (d) => d.ptb_rate_2020);
  const x = d3.scaleLinear()
    .domain([0, maxRate * 1.05])
    .range([PAD_LEFT, WIDTH - PAD_RIGHT]);
  const y = d3.scaleBand().domain(top.map((d) => d.iso3))
    .range([PAD_TOP, HEIGHT - PAD_BOTTOM]).padding(0.18);

  const rows = g.selectAll("g.row").data(top, (d) => d.iso3).enter().append("g")
    .attr("class", "row")
    .attr("transform", (d) => `translate(0,${y(d.iso3)})`);

  rows.append("rect")
    .attr("x", PAD_LEFT).attr("y", 0)
    .attr("height", y.bandwidth()).attr("width", 0)
    .attr("fill", (d) => ptbColor(d.ptb_rate_2020))
    .attr("opacity", 0.95)
    .style("cursor", "pointer")
    .on("mouseover", (_e, d) => {
      updateCallout(d);
      rows.selectAll("rect").attr("opacity", (dd) => dd.iso3 === d.iso3 ? 1 : 0.25);
      rows.selectAll("text.label").attr("opacity", (dd) => dd.iso3 === d.iso3 ? 1 : 0.25);
    })
    .on("mouseout", () => {
      hideCallout();
      rows.selectAll("rect").attr("opacity", 0.95);
      rows.selectAll("text.label").attr("opacity", 1);
    })
    .transition().duration(900).delay((_d, i) => i * 25)
    .attr("width", (d) => x(d.ptb_rate_2020) - PAD_LEFT);

  rows.append("text").attr("class", "label")
    .attr("x", PAD_LEFT - 8).attr("y", y.bandwidth() / 2 + 4)
    .attr("text-anchor", "end")
    .style("font", "12px 'Open Sans',system-ui,sans-serif")
    .style("fill", "#242852")
    .text((d) => d.name);

  rows.append("text").attr("class", "value")
    .attr("x", (d) => x(d.ptb_rate_2020) + 6)
    .attr("y", y.bandwidth() / 2 + 4)
    .attr("text-anchor", "start")
    .style("font", "600 11px 'Open Sans',system-ui,sans-serif")
    .style("fill", "#242852")
    .style("opacity", 0)
    .text((d) => d.ptb_rate_2020.toFixed(1) + "%")
    .transition().delay(700).duration(400)
    .style("opacity", 1);

  g.append("text").attr("x", WIDTH - PAD_RIGHT).attr("y", PAD_TOP - 30)
    .attr("text-anchor", "end")
    .style("font", "400 12px 'Oswald',system-ui,sans-serif")
    .style("fill", "#888")
    .text("Preterm birth rate, 2020 (% of livebirths) →");

  // HIC reference line.
  const tx = x(HIC_REFERENCE_RATE);
  g.append("line").attr("class", "target-line")
    .attr("x1", tx).attr("x2", tx)
    .attr("y1", PAD_TOP - 8).attr("y2", HEIGHT - PAD_BOTTOM + 6)
    .attr("stroke", "#F8A623").attr("stroke-width", 1.8)
    .attr("stroke-dasharray", "5 3")
    .attr("opacity", 0)
    .transition().delay(1000).duration(600).attr("opacity", 1);

  g.append("text").attr("class", "target-label")
    .attr("x", tx + 6).attr("y", PAD_TOP - 30).attr("text-anchor", "start")
    .style("font", "600 11px 'Open Sans',system-ui,sans-serif")
    .style("fill", "#F8A623")
    .text(`High-income ref.`)
    .style("opacity", 0)
    .transition().delay(1100).duration(400).style("opacity", 1);
  g.append("text").attr("class", "target-label")
    .attr("x", tx + 6).attr("y", PAD_TOP - 18).attr("text-anchor", "start")
    .style("font", "400 10px 'Open Sans',system-ui,sans-serif")
    .style("fill", "#F8A623")
    .text(`≈ ${HIC_REFERENCE_RATE}%`)
    .style("opacity", 0)
    .transition().delay(1100).duration(400).style("opacity", 1);
}
