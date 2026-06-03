// Africa preterm births & NMR — shared utilities for main.js and the scene modules.

import { SDG_NMR_TARGET } from "./main.js";

// ---------------------------------------------------------------------------
// Step circles + mode-switch buttons
// ---------------------------------------------------------------------------

export function setActiveCircle(num) {
  d3.selectAll(".circleBase").classed("activeCircle", false);
  const el = d3.select(`#circle_${num}`);
  if (!el.empty()) el.classed("activeCircle", true);
}

export function setMode(mode) {
  d3.selectAll(".mode-btn").classed("active", false);
  const id = {
    ptb:   "popButton",
    nmr:   "landButton",
    count: "densButton",
  }[mode] ?? "popButton";
  d3.select(`#${id}`).classed("active", true);
}

// ---------------------------------------------------------------------------
// Right-panel narration
// ---------------------------------------------------------------------------

export function setSection({ hero = "", title = "", body = "" } = {}) {
  d3.select("#sectionHero").html(hero);
  d3.select("#sectionTitle").html(title);
  d3.select("#sectionText").html(body);
}

export function clearNarration() {
  d3.select("#sectionHero").html("");
  d3.select("#sectionTitle").html("");
  d3.select("#sectionText").html("");
}

export function showModeSwitch(show) {
  d3.select("#modeSwitch").style("display", show ? "" : "none");
}

// ---------------------------------------------------------------------------
// Country callout (lower-left of chart). Layout:
//               | PTB rate | NMR | Babies
//   2010        | ...      | ... | ...
//   2020        | ...      | ... | ...
//   status      | (SDG 3.2 met / not, change band)
// ---------------------------------------------------------------------------

const fmtPct  = d3.format(".1f");
const fmt0    = d3.format(",.0f");

function compactCount(n) {
  if (n >= 1e6) return (n / 1e6).toFixed(2) + "M";
  if (n >= 1e3) return (n / 1e3).toFixed(0) + "K";
  return String(n);
}

export function updateCallout(country) {
  d3.select("#callOutCity").html(
    `${country.name} <span style="color:#888;font-weight:400;">— ${country.iso3}</span>`
  );

  d3.select("#td-ptb-2010").html(fmtPct(country.ptb_rate_2010) + "%");
  d3.select("#td-ptb-2020").html(fmtPct(country.ptb_rate_2020) + "%");
  d3.select("#td-nmr-2010").html(fmtPct(country.nmr_2010));
  d3.select("#td-nmr-2020").html(fmtPct(country.nmr_2020));
  d3.select("#td-count-2010").html(compactCount(country.ptb_count_2010));
  d3.select("#td-count-2020").html(compactCount(country.ptb_count_2020));

  let status, klass;
  if (country.meets_sdg_nmr_2020) {
    status = `Meets SDG 3.2 NMR target (≤${SDG_NMR_TARGET} per 1,000)`;
    klass  = "on-track-yes";
  } else {
    const gap = country.nmr_2020 - SDG_NMR_TARGET;
    status = `Off track — NMR is ${fmt0(gap)} above SDG 3.2 target`;
    klass  = "on-track-no";
  }
  d3.select("#td-on-track")
    .attr("class", klass)
    .html(status)
    .attr("colspan", 3);

  d3.select("#callOut").style("visibility", "visible");
}

export function hideCallout() {
  d3.select("#callOut").style("visibility", "hidden");
}

// ---------------------------------------------------------------------------
// Scene cleanup
// ---------------------------------------------------------------------------

export function clearGroups(groups, keep = []) {
  const keepSet = new Set(keep);
  for (const [name, g] of Object.entries(groups)) {
    if (name === "svg" || keepSet.has(name)) continue;
    g.interrupt();
    g.selectAll("*").interrupt();
    g.transition().duration(250).style("opacity", 0).end()
      .then(() => g.selectAll("*").remove())
      .catch(() => {});
  }
  for (const name of keep) {
    if (groups[name]) groups[name].style("opacity", 1);
  }
}

// ---------------------------------------------------------------------------
// Africa Mercator projection — memoised per (width, height).
// ---------------------------------------------------------------------------

let _projection = null;
let _projectionKey = "";
export function africaProjection(basemap, width, height) {
  const key = `${width}x${height}`;
  if (_projection && _projectionKey === key) return _projection;
  _projection = d3.geoMercator().fitSize([width, height], basemap);
  _projectionKey = key;
  return _projection;
}

// ---------------------------------------------------------------------------
// Reusable: draw basemap into a group.
// ---------------------------------------------------------------------------

export function drawBasemap(group, basemap, projection, { fill = "#f2efe8", stroke = "#d8d4c8", strokeWidth = 0.6, opacity = 1, fadeMs = 500 } = {}) {
  const path = d3.geoPath(projection);
  const sel = group.style("opacity", 1)
    .selectAll("path.country").data(basemap.features);
  const enter = sel.enter().append("path").attr("class", "country");
  enter.merge(sel)
    .attr("d", path)
    .attr("fill", fill)
    .attr("stroke", stroke)
    .attr("stroke-width", strokeWidth)
    .style("opacity", 0)
    .transition().duration(fadeMs)
    .style("opacity", opacity);
  sel.exit().remove();
}

// ---------------------------------------------------------------------------
// PTB rate colour scale.
//
// Anchored to the global story: 5% (very low), 8% high-income avg (good),
// 10% Africa avg (concerning), 14% Malawi peak (crisis).
// ---------------------------------------------------------------------------

export const ptbColor = d3.scaleLinear()
  .domain([5, 8, 10, 12, 15])
  .range(["#cfe0f3", "#F8A623", "#e88e6d", "#bc4749", "#7a1d1f"])
  .clamp(true);

// NMR colour scale — anchored to SDG 3.2 target (12).
export const nmrColor = d3.scaleLinear()
  .domain([0, 12, 25, 35, 50])
  .range(["#cfe0f3", "#F8A623", "#e88e6d", "#bc4749", "#7a1d1f"])
  .clamp(true);

export function contrastLabel(rate) {
  return rate > 11 ? "#fffaf2" : "#242852";
}

// ---------------------------------------------------------------------------
// Look-ups
// ---------------------------------------------------------------------------

export function countryByIso(countries, iso3) {
  return countries.find((c) => c.iso3 === iso3);
}

export function isoFromFeature(feat) {
  return feat.properties?.ISO_A3 || feat.properties?.iso_a3 || feat.properties?.ADM0_A3 || null;
}
