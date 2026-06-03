// Scene 4 : the fertility paradox.
// Twin panels: LEFT = continent-wide preterm RATE (flat), RIGHT = preterm
// COUNT (growing). The mode-switch toggles between PTB and NMR views.

import {
  clearGroups, clearNarration, hideCallout, setSection, showModeSwitch,
} from "../helpers.js";
import { WIDTH, HEIGHT, BASE_YEAR, TARGET_YEAR, seriesByIso } from "../main.js";

const PAD_LEFT = 60, PAD_RIGHT = 40, PAD_TOP = 110, PAD_BOTTOM = 80, GUTTER = 60;

export default async function fertilityParadox({ state, groups, signal }) {
  clearGroups(groups, ["paradox"]);
  clearNarration();
  hideCallout();
  showModeSwitch(true);

  // ---- Continent-level aggregates by year (2010-2020) ----
  // Rate = livebirth-weighted average across countries; Count = sum.
  // We have CSV endpoints (2010 + 2020) for count/livebirths. For yearly rate,
  // we use ptbSeries (year-by-year per-country) and weight by 2020 livebirths
  // as a reasonable proxy for the country's contribution.
  const countriesByIso = new Map(state.countries.map((c) => [c.iso3, c]));

  const yearly = [];
  for (let y = BASE_YEAR; y <= TARGET_YEAR; y++) {
    let numer = 0, denom = 0;
    for (const c of state.countries) {
      const series = seriesByIso.get(c.iso3) ?? [];
      const row = series.find((r) => r.year === y);
      if (row && c.livebirths_2020) {
        numer += row.rate * c.livebirths_2020;
        denom += c.livebirths_2020;
      }
    }
    yearly.push({ year: y, rate: denom > 0 ? numer / denom : null });
  }

  // Linearly interpolate count and NMR between 2010 and 2020 endpoints
  // (we only have endpoints for count; the rate series gives the shape, but
  // continent-level the story is well captured by a straight interpolation).
  const c2010 = d3.sum(state.countries, (c) => c.ptb_count_2010);
  const c2020 = d3.sum(state.countries, (c) => c.ptb_count_2020);
  const nmr2010 = d3.mean(state.countries, (c) => c.nmr_2010);
  const nmr2020 = d3.mean(state.countries, (c) => c.nmr_2020);

  yearly.forEach((r) => {
    const t = (r.year - BASE_YEAR) / (TARGET_YEAR - BASE_YEAR);
    r.count = c2010 + (c2020 - c2010) * t;
    r.nmr   = nmr2010 + (nmr2020 - nmr2010) * t;
  });

  const mode = state.rVar; // ptb | nmr | count
  const cfg = {
    ptb:   { leftLabel: "Preterm birth rate", rightLabel: "Preterm babies (per year)",
             leftAccessor: (r) => r.rate, rightAccessor: (r) => r.count,
             leftFmt: (v) => v.toFixed(1) + "%", rightFmt: (v) => (v / 1e6).toFixed(2) + "M" },
    nmr:   { leftLabel: "Neonatal mortality rate", rightLabel: "Preterm babies (per year)",
             leftAccessor: (r) => r.nmr, rightAccessor: (r) => r.count,
             leftFmt: (v) => v.toFixed(1), rightFmt: (v) => (v / 1e6).toFixed(2) + "M" },
    count: { leftLabel: "Preterm birth rate", rightLabel: "Annual livebirths (Africa)",
             leftAccessor: (r) => r.rate, rightAccessor: (r) => r.count * 100 / Math.max(r.rate, 0.001),
             leftFmt: (v) => v.toFixed(1) + "%", rightFmt: (v) => (v / 1e6).toFixed(1) + "M" },
  }[mode] ?? null;

  const leftDeltaPct = (() => {
    const a = cfg.leftAccessor(yearly[0]);
    const b = cfg.leftAccessor(yearly[yearly.length - 1]);
    return ((b - a) / a) * 100;
  })();
  const rightDeltaPct = (() => {
    const a = cfg.rightAccessor(yearly[0]);
    const b = cfg.rightAccessor(yearly[yearly.length - 1]);
    return ((b - a) / a) * 100;
  })();

  const bodyByMode = {
    ptb: `
      Africa's preterm birth rate barely moved between 2010 and 2020
      (<span style="color:#bc4749;">${leftDeltaPct >= 0 ? "+" : ""}${leftDeltaPct.toFixed(1)}%</span>).
      <br/><br/>
      The count of preterm babies still grew by
      <span style="color:#bc4749;font-weight:600;">+${rightDeltaPct.toFixed(0)}%</span>
      over the same decade. With the rate flat, a larger birth cohort
      arithmetically produces more preterm babies.`,
    nmr: `
      Neonatal mortality did fall by roughly
      <span style="color:#005CB9;">${Math.abs(leftDeltaPct).toFixed(0)}%</span>
      across African countries on average. Care for babies after they arrive
      has improved.
      <br/><br/>
      Yet the count of preterm babies still grew by
      <span style="color:#bc4749;">+${rightDeltaPct.toFixed(0)}%</span> over
      the same period. Preventing preterm birth in the first place has not
      kept pace.`,
    count: `
      Africa's total annual livebirths grew from roughly
      <span style="color:#bc4749;">${(yearly[0].count * 100 / yearly[0].rate / 1e6).toFixed(0)}M</span>
      to <span style="color:#bc4749;">${(yearly[yearly.length-1].count * 100 / yearly[yearly.length-1].rate / 1e6).toFixed(0)}M</span>
      across the decade. With the preterm rate flat, a larger denominator
      arithmetically produces more preterm babies. That is the mechanism
      behind the paradox.`,
  };

  setSection({
    title: "The fertility paradox",
    body: bodyByMode[mode] ?? bodyByMode.ptb,
  });

  if (signal.aborted) return;

  const g = groups.paradox.style("opacity", 1);
  g.selectAll("*").remove();

  const panelW = (WIDTH - PAD_LEFT - PAD_RIGHT - GUTTER) / 2;
  const panelH = HEIGHT - PAD_TOP - PAD_BOTTOM;

  // Big header
  g.append("text").attr("x", WIDTH / 2).attr("y", 50).attr("text-anchor", "middle")
    .style("font", "300 22px 'Oswald',system-ui,sans-serif").style("fill", "#242852")
    .text(`Africa, 2010 → 2020`);

  // ---- LEFT panel ----
  drawPanel({
    g, x: PAD_LEFT, y: PAD_TOP, w: panelW, h: panelH,
    title: cfg.leftLabel,
    deltaPct: leftDeltaPct,
    data: yearly.map((r) => ({ year: r.year, value: cfg.leftAccessor(r) })),
    fmt: cfg.leftFmt,
    color: Math.abs(leftDeltaPct) < 2 ? "#888" : (leftDeltaPct < 0 ? "#005CB9" : "#bc4749"),
  });

  // ---- RIGHT panel ----
  drawPanel({
    g, x: PAD_LEFT + panelW + GUTTER, y: PAD_TOP, w: panelW, h: panelH,
    title: cfg.rightLabel,
    deltaPct: rightDeltaPct,
    data: yearly.map((r) => ({ year: r.year, value: cfg.rightAccessor(r) })),
    fmt: cfg.rightFmt,
    color: rightDeltaPct >= 5 ? "#bc4749" : (rightDeltaPct <= -5 ? "#005CB9" : "#888"),
  });

  // Footer
  g.append("text").attr("x", WIDTH / 2).attr("y", HEIGHT - 28)
    .attr("text-anchor", "middle")
    .style("font", "11px 'Open Sans',system-ui,sans-serif").style("fill", "#888")
    .text("Toggle the metric on the right to switch panel views. Source: Ohuma et al., Lancet 2023; UN IGME.");
}

function drawPanel({ g, x, y, w, h, title, deltaPct, data, fmt, color }) {
  const panel = g.append("g").attr("transform", `translate(${x},${y})`);

  // ---- Adaptive tick precision ----
  // If the data values are very tightly clustered, the supplied fmt() will
  // round consecutive ticks to identical strings ("9.9%, 9.9%, 9.9%, …").
  // Detect that case and bump precision so each tick reads distinctly.
  const span = d3.max(data, (d) => d.value) - d3.min(data, (d) => d.value);
  const isPct = fmt(0).includes("%");
  const tickFmt = (() => {
    if (!isPct) return fmt;
    if (span < 0.3)  return (v) => v.toFixed(2) + "%";
    if (span < 1.5)  return (v) => v.toFixed(1) + "%";
    return fmt;
  })();

  // Card bg.
  panel.append("rect")
    .attr("x", 0).attr("y", 0).attr("width", w).attr("height", h)
    .attr("fill", "#fafaf6").attr("stroke", "#eee").attr("stroke-width", 0.8).attr("rx", 4);

  // Title bar.
  panel.append("text").attr("x", 16).attr("y", 26)
    .style("font", "400 14px 'Oswald',system-ui,sans-serif").style("fill", "#242852")
    .text(title);

  // Delta badge top-right.
  const sign = deltaPct >= 0 ? "+" : "";
  panel.append("text").attr("x", w - 16).attr("y", 26)
    .attr("text-anchor", "end")
    .style("font", "700 18px 'Open Sans',system-ui,sans-serif")
    .style("fill", color)
    .text(`${sign}${deltaPct.toFixed(0)}%`);
  panel.append("text").attr("x", w - 16).attr("y", 42)
    .attr("text-anchor", "end")
    .style("font", "10px 'Open Sans',system-ui,sans-serif").style("fill", "#888")
    .text("change 2010 → 2020");

  // Scales.
  const xs = d3.scaleLinear().domain(d3.extent(data, (d) => d.year))
    .range([24, w - 24]);
  const yExtent = d3.extent(data, (d) => d.value);
  // Pad the y-domain so the line doesn't kiss the top/bottom.
  const pad = (yExtent[1] - yExtent[0]) * 0.25 || yExtent[1] * 0.15;
  const ys = d3.scaleLinear().domain([yExtent[0] - pad, yExtent[1] + pad])
    .range([h - 50, 60]);

  // Gridlines (deduped: skip a tick if its label collides with the previous one).
  const seenLabels = new Set();
  ys.ticks(4).forEach((t) => {
    const label = tickFmt(t);
    if (seenLabels.has(label)) return;
    seenLabels.add(label);
    panel.append("line")
      .attr("x1", 24).attr("x2", w - 24)
      .attr("y1", ys(t)).attr("y2", ys(t))
      .attr("stroke", "#e8e6df").attr("stroke-width", 0.6);
    panel.append("text").attr("x", 18).attr("y", ys(t) + 4)
      .attr("text-anchor", "end")
      .style("font", "10px 'Open Sans',system-ui,sans-serif").style("fill", "#888")
      .text(label);
  });

  // Line.
  const line = d3.line()
    .x((d) => xs(d.year))
    .y((d) => ys(d.value))
    .curve(d3.curveMonotoneX);
  panel.append("path").datum(data)
    .attr("fill", "none").attr("stroke", color).attr("stroke-width", 2.5)
    .attr("d", line)
    .attr("stroke-dasharray", function () { return this.getTotalLength(); })
    .attr("stroke-dashoffset", function () { return this.getTotalLength(); })
    .transition().duration(1200)
    .attr("stroke-dashoffset", 0);

  // Endpoint marker + label.
  const last = data[data.length - 1];
  const first = data[0];
  panel.append("circle")
    .attr("cx", xs(first.year)).attr("cy", ys(first.value))
    .attr("r", 0).attr("fill", "#B0B0B0")
    .transition().delay(200).duration(300).attr("r", 4);
  panel.append("circle")
    .attr("cx", xs(last.year)).attr("cy", ys(last.value))
    .attr("r", 0).attr("fill", color)
    .transition().delay(1200).duration(300).attr("r", 5);
  // Offset labels by the dot radius + a small gap so the dot can't cover the digits.
  panel.append("text")
    .attr("x", xs(first.year) + 8).attr("y", ys(first.value) - 10)
    .attr("text-anchor", "start")
    .style("font", "600 11px 'Open Sans',system-ui,sans-serif").style("fill", "#666")
    .text(`${first.year}: ${fmt(first.value)}`)
    .style("opacity", 0).transition().delay(400).duration(400).style("opacity", 1);
  panel.append("text")
    .attr("x", xs(last.year) - 8).attr("y", ys(last.value) - 10)
    .attr("text-anchor", "end")
    .style("font", "700 12px 'Open Sans',system-ui,sans-serif").style("fill", color)
    .text(`${last.year}: ${fmt(last.value)}`)
    .style("opacity", 0).transition().delay(1400).duration(400).style("opacity", 1);

  // X-axis years.
  [2010, 2015, 2020].forEach((yr) => {
    panel.append("text").attr("x", xs(yr)).attr("y", h - 12)
      .attr("text-anchor", "middle")
      .style("font", "10px 'Open Sans',system-ui,sans-serif").style("fill", "#888")
      .text(yr);
  });
}
