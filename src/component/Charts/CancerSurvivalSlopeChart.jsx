import { useEffect, useRef, useState } from "react";
import * as d3 from "d3";

// label overlap fix
function dodge(positions, separation = 12, maxiter = 10) {
  positions = [...positions];
  const n = positions.length;
  if (n <= 1) return positions;

  for (let iter = 0; iter < maxiter; iter++) {
    let changed = false;
    for (let i = 1; i < n; i++) {
      const delta = positions[i] - positions[i - 1];
      if (delta < separation) {
        const shift = (separation - delta) / 2;
        positions[i - 1] -= shift;
        positions[i] += shift;
        changed = true;
      }
    }
    if (!changed) break;
  }
  return positions;
}

// 🎨 Color themes
const COLOR_THEMES = {
  Default: "#111827",
  Blue: "#2563eb",
  Green: "#16a34a",
  Purple: "#7c3aed",
};

const CancerSurvivalSlopeChart = () => {
  const ref = useRef(null);

  const [view, setView] = useState("2D");   // 2D / 3D
  const [color, setColor] = useState("Default");

  useEffect(() => {
    const svg = d3.select(ref.current);
    svg.selectAll("*").remove();

    const width = 928;
    const height = 600;
    const margin = { top: 50, right: 80, bottom: 30, left: 80 };
    const padding = 6;

    d3.csv("/cancer.csv", d3.autoType).then(data => {
      const steps = ["5 Year", "10 Year", "15 Year", "20 Year"];

      const x = d3.scalePoint()
        .domain(steps)
        .range([margin.left, width - margin.right])
        .padding(0.6);

      const y = d3.scaleLinear()
        .domain(d3.extent(data, d => d.survival))
        .nice()
        .range([height - margin.bottom, margin.top]);

      const line = d3.line()
        .x(d => x(d.year))
        .y(d => y(d.survival));

      svg
        .attr("viewBox", `0 0 ${width} ${height}`)
        .style("background", "white")
        .style("font", "11px sans-serif");

      // 🏷️ TITLE
      svg.append("text")
        .attr("x", margin.left)
        .attr("y", 25)
        .attr("font-size", 16)
        .attr("font-weight", 700)
        .text("Cancer Survival Rate – Slope Chart");

      // X labels
      svg.append("g")
        .attr("text-anchor", "middle")
        .selectAll("g")
        .data(steps)
        .join("g")
        .attr("transform", d => `translate(${x(d)},40)`)
        .call(g => g.append("text").text(d => d).attr("font-weight", 600));

      const groups = d3.group(data, d => d.name);

      /* ===================== 3D Z-AXIS (DEPTH) ===================== */
      if (view === "3D") {
        svg.append("g")
          .attr("fill", "none")
          .attr("stroke", "#d1d5db")
          .attr("stroke-width", 3)
          .selectAll("path")
          .data(groups)
          .join("path")
          .attr("d", ([, values]) => line(values))
          .attr("transform", "translate(6,-6)"); // 👈 Z-depth
      }

      /* ===================== MAIN LINES ===================== */
      svg.append("g")
        .attr("fill", "none")
        .attr("stroke", COLOR_THEMES[color])
        .attr("stroke-width", 2)
        .selectAll("path")
        .data(groups)
        .join("path")
        .attr("d", ([, values]) => line(values));

      /* ===================== LABELS ===================== */
      svg.append("g")
        .selectAll("g")
        .data(d3.group(data, d => d.year))
        .join("g")
        .attr("transform", ([step]) =>
          `translate(${x(step) + (step === "5 Year" ? -padding : step === "20 Year" ? padding : 0)},0)`
        )
        .attr("text-anchor", ([step]) =>
          step === "5 Year" ? "end" : step === "20 Year" ? "start" : "middle"
        )
        .selectAll("text")
        .data(([step, values]) =>
          d3.zip(
            values.map(d =>
              step === "5 Year"
                ? `${d.name} ${d.survival}`
                : step === "20 Year"
                ? `${d.survival} ${d.name}`
                : `${d.survival}`
            ),
            dodge(values.map(d => y(d.survival)))
          )
        )
        .join("text")
        .attr("y", ([, y]) => y)
        .attr("dy", "0.35em")
        .text(([text]) => text)
        .attr("fill", "#111")
        .attr("stroke", "#fff")
        .attr("stroke-width", 4)
        .attr("paint-order", "stroke");
    });
  }, [view, color]);

  return (
    <div className="bg-white p-6 rounded-lg shadow">
      {/* 🔽 CONTROLS */}
      <div className="flex gap-6 mb-4">
        <div>
          <label className="font-semibold mr-2">View:</label>
          <select value={view} onChange={e => setView(e.target.value)}>
            <option value="2D">2D</option>
            <option value="3D">3D</option>
          </select>
        </div>

        <div>
          <label className="font-semibold mr-2">Color:</label>
          <select value={color} onChange={e => setColor(e.target.value)}>
            {Object.keys(COLOR_THEMES).map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>

      <svg ref={ref} />
    </div>
  );
};

export default CancerSurvivalSlopeChart;
