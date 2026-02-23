import { useEffect, useRef, useState } from "react";
import * as d3 from "d3";

/* ================= HELPERS ================= */
const parseYear = (v) => {
  if (!v) return NaN;
  const s = v.toString().trim().toUpperCase();
  if (s.includes("BC")) return -Number(s.replace(/[^0-9]/g, ""));
  if (s.includes("AD")) return Number(s.replace(/[^0-9]/g, ""));
  return Number(s.replace(/[^0-9]/g, ""));
};

const pickByKeyword = (obj, keywords) => {
  const key = Object.keys(obj).find(k =>
    keywords.some(w => k.toLowerCase().includes(w))
  );
  return key ? obj[key] : undefined;
};

/* ================= COLOR THEMES ================= */
const COLOR_THEMES = {
  Tableau: d3.schemeTableau10,
  Set2: d3.schemeSet2,
  Dark2: d3.schemeDark2,
};

/* ================= COMPONENT ================= */
const WorldHistoryTimeline = () => {
  const svgRef = useRef(null);
  const tooltipRef = useRef(null);

  const [sortBy, setSortBy] = useState("time");
  const [theme, setTheme] = useState("Tableau");
  const [view, setView] = useState("2D"); // 2D / 3D
  const [data, setData] = useState([]);

  /* ========== LOAD CSV ========== */
  useEffect(() => {
    d3.csv("/civilization timelines - civilization timelines.csv").then(raw => {
      const parsed = raw
        .map(d => ({
          name: pickByKeyword(d, ["civilization", "name"]),
          region: pickByKeyword(d, ["region"]),
          start: parseYear(pickByKeyword(d, ["start", "from"])),
          end: parseYear(pickByKeyword(d, ["end", "to"])),
        }))
        .filter(d =>
          d.name &&
          !isNaN(d.start) &&
          !isNaN(d.end) &&
          d.end > d.start
        );

      setData(parsed);
    });
  }, []);

  /* ========== DRAW CHART ========== */
  useEffect(() => {
    if (!data.length) return;

    const sorted = [...data].sort(
      sortBy === "time"
        ? (a, b) => a.start - b.start
        : (a, b) => d3.ascending(a.region, b.region) || a.start - b.start
    );

    const margin = { top: 90, right: 40, bottom: 30, left: 360 };
    const width = 900;
    const barHeight = 26;
    const depth = view === "3D" ? 10 : 0;

    const height =
      sorted.length * barHeight +
      margin.top +
      margin.bottom +
      depth;

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    svg
      .attr("width", width)
      .attr("height", height)
      .style("background", "#fff")
      .style("font-family", "sans-serif")
      .style("font-size", "12px");

    /* ===== TITLE ===== */
    svg.append("text")
      .attr("x", width / 2)
      .attr("y", 30)
      .attr("text-anchor", "middle")
      .attr("font-size", 20)
      .attr("font-weight", 700)
      .text("World History Timeline (Civilizations)");

    const x = d3.scaleLinear()
      .domain([
        d3.min(sorted, d => d.start),
        d3.max(sorted, d => d.end)
      ])
      .range([margin.left, width - margin.right - depth]);

    const y = d3.scaleBand()
      .domain(sorted.map(d => d.name))
      .range([margin.top, height - margin.bottom - depth])
      .padding(0.25);

    const color = d3.scaleOrdinal(COLOR_THEMES[theme]);
    const tooltip = d3.select(tooltipRef.current);

    /* ===== MAIN BARS ===== */
    const bars = svg.append("g")
      .selectAll("rect.main")
      .data(sorted)
      .join("rect")
      .attr("class", "main")
      .attr("x", d => x(d.start))
      .attr("y", d => y(d.name))
      .attr("width", d => Math.max(2, x(d.end) - x(d.start)))
      .attr("height", y.bandwidth())
      .attr("fill", d => color(d.region))
      .on("mousemove", (event, d) => {
        tooltip
          .style("opacity", 1)
          .html(
            `<strong>${d.name}</strong><br/>
             ${d.start < 0 ? Math.abs(d.start) + " BC" : d.start + " AD"}
             →
             ${d.end < 0 ? Math.abs(d.end) + " BC" : d.end + " AD"}`
          )
          .style("left", event.pageX + 12 + "px")
          .style("top", event.pageY + 12 + "px");
      })
      .on("mouseleave", () => tooltip.style("opacity", 0));

    /* ===== Z AXIS DEPTH (ONLY IN 3D) ===== */
    if (view === "3D") {
      svg.append("g")
        .selectAll("polygon")
        .data(sorted)
        .join("polygon")
        .attr("fill", d => d3.color(color(d.region)).darker(0.8))
        .attr("points", d => {
          const x0 = x(d.start);
          const x1 = x(d.end);
          const y0 = y(d.name);
          const h = y.bandwidth();
          return `
            ${x1},${y0}
            ${x1 + depth},${y0 + depth}
            ${x1 + depth},${y0 + h + depth}
            ${x1},${y0 + h}
          `;
        });
    }

    /* ===== Y AXIS ===== */
    svg.append("g")
      .attr("transform", `translate(${margin.left},0)`)
      .call(d3.axisLeft(y).tickSize(0))
      .call(g => g.select(".domain").remove());

    /* ===== X AXIS ===== */
    svg.append("g")
      .attr("transform", `translate(0,${height - margin.bottom - depth})`)
      .call(
        d3.axisBottom(x)
          .ticks(10)
          .tickFormat(d =>
            d < 0 ? `${Math.abs(d)} BC` : `${d} AD`
          )
      );

  }, [data, sortBy, theme, view]);

  return (
    <div className="bg-white p-6 rounded-lg shadow">
      {/* ===== CONTROLS ===== */}
      <div className="flex gap-6 mb-4 flex-wrap">
        <div>
          <label className="font-semibold mr-2">Sort:</label>
          <select value={sortBy} onChange={e => setSortBy(e.target.value)}>
            <option value="time">Time</option>
            <option value="region">Region</option>
          </select>
        </div>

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

      {/* SVG */}
      <svg ref={svgRef} />

      {/* TOOLTIP */}
      <div
        ref={tooltipRef}
        style={{
          position: "fixed",
          pointerEvents: "none",
          background: "rgba(0,0,0,0.75)",
          color: "#fff",
          padding: "6px 8px",
          borderRadius: 4,
          fontSize: 12,
          opacity: 0,
          zIndex: 9999
        }}
      />
    </div>
  );
};

export default WorldHistoryTimeline;
