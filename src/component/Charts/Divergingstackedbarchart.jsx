import React, { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import * as THREE from "three";

const COLOR_THEMES = {
  RedGreen: v => (v < 0 ? "#ef4444" : "#22c55e"),
  Blue: () => "#2563eb",
  Purple: () => "#7c3aed",
  Orange: () => "#ea580c",
};

const DivergingStackedBarChart = ({ csvPath = "/politifact.csv" }) => {
  const svgRef = useRef(null);
  const threeRef = useRef(null);

  const [view, setView] = useState("2D");     // 2D | 3D
  const [theme, setTheme] = useState("RedGreen");
  const [data, setData] = useState([]);

  /* ---------- LOAD LIVE CSV ---------- */
  useEffect(() => {
    const categories = {
      "pants-fire": "Pants on fire!",
      false: "False",
      "mostly-false": "Mostly false",
      "barely-true": "Mostly false",
      "half-true": "Half true",
      "mostly-true": "Mostly true",
      true: "True",
    };

    d3.csv(csvPath, ({ speaker, ruling, count }) =>
      categories[ruling]
        ? { speaker, category: categories[ruling], value: +count }
        : null
    ).then(raw => {
      // normalize per speaker
      d3.rollup(
        raw,
        g => {
          const sum = d3.sum(g, d => d.value);
          g.forEach(d => (d.value /= sum));
        },
        d => d.speaker
      );
      setData(raw);
    });
  }, [csvPath]);

  /* ---------- 2D CHART (D3) ---------- */
  useEffect(() => {
    if (view !== "2D" || !data.length) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const width = 900;
    const height = 420;
    const margin = { top: 40, right: 30, bottom: 20, left: 120 };

    svg.attr("width", width).attr("height", height);

    const speakers = [...new Set(data.map(d => d.speaker))];

    const x = d3.scaleLinear()
      .domain([-1, 1])
      .range([margin.left, width - margin.right]);

    const y = d3.scaleBand()
      .domain(speakers)
      .range([margin.top, height - margin.bottom])
      .padding(0.2);

    svg.append("g")
      .selectAll("rect")
      .data(data)
      .join("rect")
      .attr("x", d => x(Math.min(0, d.value)))
      .attr("y", d => y(d.speaker))
      .attr("width", d => Math.abs(x(d.value) - x(0)))
      .attr("height", y.bandwidth())
      .attr("fill", d => COLOR_THEMES[theme](d.value));

    svg.append("g")
      .attr("transform", `translate(0,${margin.top})`)
      .call(d3.axisTop(x).ticks(5, "%"));

    svg.append("g")
      .attr("transform", `translate(${x(0)},0)`)
      .call(d3.axisLeft(y).tickSize(0));
  }, [view, theme, data]);

  /* ---------- TRUE 3D CHART (Z-AXIS) ---------- */
  useEffect(() => {
    if (view !== "3D" || !data.length) return;

    threeRef.current.innerHTML = "";

    const width = 900;
    const height = 500;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xffffff);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(8, 8, 12);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    threeRef.current.appendChild(renderer.domElement);

    scene.add(new THREE.DirectionalLight(0xffffff, 1));
    scene.add(new THREE.AxesHelper(6)); // X Y Z

    const speakers = [...new Set(data.map(d => d.speaker))];
    const categories = [...new Set(data.map(d => d.category))];

    data.forEach(d => {
      const xVal = d.value * 5;
      const yVal = speakers.indexOf(d.speaker);
      const zVal = categories.indexOf(d.category);

      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(Math.abs(xVal), 0.5, 0.5),
        new THREE.MeshStandardMaterial({
          color: COLOR_THEMES[theme](xVal),
        })
      );

      bar.position.set(xVal / 2, yVal, zVal);
      scene.add(bar);
    });

    const animate = () => {
      requestAnimationFrame(animate);
      renderer.render(scene, camera);
    };
    animate();
  }, [view, theme, data]);

  return (
    <div className="bg-white p-4 rounded shadow">
      <h2 className="text-lg font-semibold mb-3">
        Diverging Stacked Chart
      </h2>

      {/* 🔽 DROPDOWNS */}
      <div style={{ marginBottom: 12, display: "flex", gap: 16 }}>
        <div>
          <label style={{ fontWeight: 600, marginRight: 6 }}>View:</label>
          <select value={view} onChange={e => setView(e.target.value)}>
            <option value="2D">2D</option>
            <option value="3D">3D</option>
          </select>
        </div>

        <div>
          <label style={{ fontWeight: 600, marginRight: 6 }}>
            Color Theme:
          </label>
          <select value={theme} onChange={e => setTheme(e.target.value)}>
            {Object.keys(COLOR_THEMES).map(t => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
      </div>

      {view === "2D" && <svg ref={svgRef} />}
      {view === "3D" && <div ref={threeRef} />}
    </div>
  );
};

export default DivergingStackedBarChart;
