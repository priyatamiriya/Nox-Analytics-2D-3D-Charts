import React, { useEffect, useRef, useState } from "react";
import * as d3 from "d3";

const COLOR_THEMES = {
  Category10: d3.schemeCategory10,
  Tableau: d3.schemeTableau10,
  Set2: d3.schemeSet2,
};

const MarimekkoChart = ({ csvPath = "/sales.csv" }) => {
  const svgRef = useRef();

  const [view, setView] = useState("2D");      // 2D / 3D
  const [theme, setTheme] = useState("Category10");

  useEffect(() => {
    (async () => {
      const raw = await d3.csv(csvPath, d3.autoType);
      if (!raw || !raw.length) return;

      // 🔑 BUILD HIERARCHY
      const data = {
        name: "root",
        children: Array.from(
          d3.group(raw, d => d.market),
          ([market, values]) => ({
            name: market,
            children: values.map(d => ({
              name: d.segment,
              value: d.value,
            })),
          })
        ),
      };

      const width = 1000;
      const height = 500;
      const marginTop = 70;
      const depth = view === "3D" ? 14 : 0;

      const svg = d3.select(svgRef.current);
      svg.selectAll("*").remove();

      svg
        .attr("width", width)
        .attr("height", height + depth)
        .style("background", "#fff")
        .style("font-family", "sans-serif")
        .style("font-size", "11px");

      // 🏷️ GRAPH TITLE
      svg.append("text")
        .attr("x", width / 2)
        .attr("y", 28)
        .attr("text-anchor", "middle")
        .attr("font-size", "18px")
        .attr("font-weight", 700)
        .text("Marimekko Chart – Market vs Segment Sales");

      const root = d3.hierarchy(data).sum(d => d.value);

      d3.treemap()
        .tile(d3.treemapSliceDice)
        .size([width - depth, height - marginTop - depth])
        .round(true)(root);

      const color = d3.scaleOrdinal(COLOR_THEMES[theme]);

      // 🟩 MARKETS
      const market = svg.selectAll(".market")
        .data(root.children)
        .join("g")
        .attr("transform", d => `translate(${d.x0},${d.y0 + marginTop})`);

      market.append("text")
        .attr("x", 4)
        .attr("y", -10)
        .attr("font-weight", 700)
        .text(d => d.data.name);

      // 🟦 SEGMENTS
      const cell = market.selectAll(".cell")
        .data(d => d.children)
        .join("g")
        .attr("transform", d =>
          `translate(${d.x0 - d.parent.x0},${d.y0 - d.parent.y0})`
        );

      // 🔲 MAIN FACE
      cell.append("rect")
        .attr("width", d => Math.max(1, d.x1 - d.x0 - 1))
        .attr("height", d => Math.max(1, d.y1 - d.y0 - 1))
        .attr("fill", d => color(d.data.name))
        .attr("stroke", "#fff");

      // 🧱 Z-AXIS (ONLY IN 3D)
      if (view === "3D") {
        // Right face
        cell.append("polygon")
          .attr("fill", d => d3.color(color(d.data.name)).darker(0.8))
          .attr("points", d => {
            const w = d.x1 - d.x0 - 1;
            const h = d.y1 - d.y0 - 1;
            return `
              ${w},0
              ${w + depth},${depth}
              ${w + depth},${h + depth}
              ${w},${h}
            `;
          });

        // Bottom face
        cell.append("polygon")
          .attr("fill", d => d3.color(color(d.data.name)).darker(1.2))
          .attr("points", d => {
            const w = d.x1 - d.x0 - 1;
            const h = d.y1 - d.y0 - 1;
            return `
              0,${h}
              ${w},${h}
              ${w + depth},${h + depth}
              ${depth},${h + depth}
            `;
          });
      }

      // 🏷️ LABELS
      cell.append("text")
        .attr("x", 6)
        .attr("y", 16)
        .attr("font-weight", 600)
        .text(d => d.data.name);

      cell.append("text")
        .attr("x", 6)
        .attr("y", 32)
        .attr("fill", "#444")
        .text(d => d.value.toLocaleString());
    })();
  }, [csvPath, view, theme]);

  return (
    <div className="bg-white p-6 rounded-lg shadow">
      {/* 🔽 CONTROLS */}
      <div className="flex gap-6 mb-4 flex-wrap">
        <div>
          <label className="font-semibold mr-2">View:</label>
          <select value={view} onChange={e => setView(e.target.value)}>
            <option value="2D">2D</option>
            <option value="3D">3D</option>
          </select>
        </div>

        <div>
          <label className="font-semibold mr-2">Color Theme:</label>
          <select value={theme} onChange={e => setTheme(e.target.value)}>
            {Object.keys(COLOR_THEMES).map(t => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
      </div>

      <svg ref={svgRef} />
    </div>
  );
};

export default MarimekkoChart;
