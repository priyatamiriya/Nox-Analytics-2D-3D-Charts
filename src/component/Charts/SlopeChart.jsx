import { useEffect, useRef, useState } from "react";
import * as d3 from "d3";

/* ---------- DODGE FUNCTION (UNCHANGED) ---------- */
function dodge(positions, separation = 10, maxiter = 10, maxerror = 0.1) {
  positions = Array.from(positions);
  const n = positions.length;
  if (n <= 1) return positions;

  const index = d3.range(n);
  for (let iter = 0; iter < maxiter; ++iter) {
    index.sort((i, j) => positions[i] - positions[j]);
    let error = 0;
    for (let i = 1; i < n; ++i) {
      const delta = positions[index[i]] - positions[index[i - 1]];
      if (delta < separation) {
        const adjust = (separation - delta) / 2;
        positions[index[i - 1]] -= adjust;
        positions[index[i]] += adjust;
        error = Math.max(error, adjust);
      }
    }
    if (error < maxerror) break;
  }
  return positions;
}

/* 🎨 COLOR THEMES */
const COLOR_THEMES = {
  Blue: {
    line: "#2563eb",
    faded: "#bfdbfe"
  },
  Green: {
    line: "#16a34a",
    faded: "#bbf7d0"
  },
  Orange: {
    line: "#ea580c",
    faded: "#fed7aa"
  }
};

const SlopeChart = () => {
  const ref = useRef(null);

  const [theme, setTheme] = useState("Blue");
  const [view, setView] = useState("2D"); // 2D / 3D

  useEffect(() => {
    const svg = d3.select(ref.current);
    svg.selectAll("*").remove();

    const width = 900;
    const height = 600;
    const margin = { top: 70, right: 160, bottom: 30, left: 160 };
    const labelPadding = 6;

    svg
      .attr("viewBox", `0 0 ${width} ${height}`)
      .style("background", "white")
      .style("font", "10px sans-serif");

    /* 🏷️ TITLE */
    svg.append("text")
      .attr("x", margin.left)
      .attr("y", 30)
      .attr("font-size", 16)
      .attr("font-weight", 700)
      .text("Government Receipts (% of GDP) — Slope Chart");

    d3.csv("/government-receipts-of-gdp.csv").then(raw => {
      const data = raw
        .map(d => ({
          country: d.country,
          v1970: +d["1970"],
          v1979: +d["1979"]
        }))
        .filter(d => isFinite(d.v1970) && isFinite(d.v1979));

      const x = d3.scalePoint()
        .domain(["1970", "1979"])
        .range([margin.left, width - margin.right])
        .padding(0.5);

      const y = d3.scaleLinear()
        .domain(d3.extent(data.flatMap(d => [d.v1970, d.v1979])))
        .nice()
        .range([height - margin.bottom, margin.top]);

      /* YEAR LABELS */
      svg.append("text")
        .attr("x", x("1970"))
        .attr("y", margin.top - 20)
        .attr("text-anchor", "middle")
        .attr("font-weight", 600)
        .text("1970");

      svg.append("text")
        .attr("x", x("1979"))
        .attr("y", margin.top - 20)
        .attr("text-anchor", "middle")
        .attr("font-weight", 600)
        .text("1979");

      /* 🌗 Z-AXIS DEPTH */
      const depth = view === "3D" ? 10 : 0;

      /* 🔹 BACK LINES (Z DEPTH LAYER) */
      if (view === "3D") {
        svg.append("g")
          .attr("stroke", COLOR_THEMES[theme].faded)
          .attr("fill", "none")
          .attr("stroke-width", 1.5)
          .selectAll("path")
          .data(data)
          .join("path")
          .attr(
            "transform",
            `translate(${depth},${-depth})`
          )
          .attr("d", d =>
            `M${x("1970")},${y(d.v1970)}L${x("1979")},${y(d.v1979)}`
          );
      }

      /* 🔵 MAIN SLOPE LINES */
      svg.append("g")
        .attr("stroke", COLOR_THEMES[theme].line)
        .attr("fill", "none")
        .attr("stroke-width", 1.8)
        .selectAll("path")
        .data(data)
        .join("path")
        .attr("d", d =>
          `M${x("1970")},${y(d.v1970)}L${x("1979")},${y(d.v1979)}`
        );

      /* LEFT LABELS */
      const leftPositions = dodge(data.map(d => y(d.v1970)));

      svg.append("g")
        .selectAll("text.left")
        .data(d3.zip(data, leftPositions))
        .join("text")
        .attr("x", x("1970") - labelPadding)
        .attr("y", d => d[1])
        .attr("dy", "0.35em")
        .attr("text-anchor", "end")
        .text(d => `${d[0].country} ${d[0].v1970}`);

      /* RIGHT LABELS */
      const rightPositions = dodge(data.map(d => y(d.v1979)));

      svg.append("g")
        .selectAll("text.right")
        .data(d3.zip(data, rightPositions))
        .join("text")
        .attr("x", x("1979") + labelPadding)
        .attr("y", d => d[1])
        .attr("dy", "0.35em")
        .attr("text-anchor", "start")
        .text(d => `${d[0].v1979} ${d[0].country}`);

      /* Z AXIS LABEL */
      if (view === "3D") {
        svg.append("text")
          .attr("x", width - 120)
          .attr("y", margin.top)
          .attr("fill", "#555")
          .attr("font-size", 11)
          .text("Z → depth");
      }
    });
  }, [theme, view]);

  return (
    <div className="bg-white p-6 rounded-lg shadow">
      {/* 🔽 CONTROLS */}
      <div className="flex gap-6 mb-4">
        <div>
          <label className="font-semibold mr-2">Color Theme:</label>
          <select value={theme} onChange={e => setTheme(e.target.value)}>
            {Object.keys(COLOR_THEMES).map(t => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="font-semibold mr-2">View:</label>
          <select value={view} onChange={e => setView(e.target.value)}>
            <option value="2D">2D</option>
            <option value="3D">3D</option>
          </select>
        </div>
      </div>

      <svg ref={ref} />
    </div>
  );
};

export default SlopeChart;
