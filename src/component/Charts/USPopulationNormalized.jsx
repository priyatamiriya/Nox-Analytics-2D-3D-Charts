import React, { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import * as THREE from "three";

const THEMES = {
  Light: { bg: "#ffffff", text: "#111", threeBg: 0xffffff },
  Dark: { bg: "#020617", text: "#ffffff", threeBg: 0x020617 }
};

const COLOR_SCHEMES = {
  Category10: d3.schemeCategory10,
  Tableau: d3.schemeTableau10,
  Accent: d3.schemeAccent
};

export default function USPopulationNormalized() {
  const d3Ref = useRef(null);
  const threeRef = useRef(null);

  const [view, setView] = useState("2D");
  const [theme, setTheme] = useState("Light");
  const [colors, setColors] = useState("Category10");

  /* ===================== MAIN EFFECT ===================== */
  useEffect(() => {
    // cleanup (prevents double render)
    if (d3Ref.current) {
      d3.select(d3Ref.current).selectAll("*").remove();
    }
    if (threeRef.current) {
      while (threeRef.current.firstChild) {
        threeRef.current.removeChild(threeRef.current.firstChild);
      }
    }

    d3.tsv("/population.tsv").then(raw => {
      const years = d3.range(1790, 2000, 10);

      const states = raw.map(d => ({
        name: d[""],
        values: years.map(y => +String(d[y]).replace(/,/g, "") || 0)
      }));

      const data = years.map((y, i) => {
        const row = { date: new Date(Date.UTC(y, 0, 1)) };
        states.forEach(s => (row[s.name] = s.values[i]));
        return row;
      });

      const keys = states.map(d => d.name);

      if (view === "2D") {
        render2D(data, keys);
      } else {
        render3D(data, keys);
      }
    });

  }, [view, theme, colors]);

  /* ===================== 2D (ORIGINAL LOGIC) ===================== */
  function render2D(data, keys) {
    const width = 928;
    const height = 720;
    const margin = { top: 50, right: 10, bottom: 40, left: 60 };

    const series = d3.stack()
      .keys(keys)
      .offset(d3.stackOffsetExpand)(data);

    const x = d3.scaleUtc()
      .domain(d3.extent(data, d => d.date))
      .range([margin.left, width - margin.right]);

    const y = d3.scaleLinear()
      .domain([0, 1])
      .range([height - margin.bottom, margin.top]);

    const color = d3.scaleOrdinal()
      .domain(keys)
      .range(COLOR_SCHEMES[colors]);

    const area = d3.area()
      .curve(d3.curveBasis)
      .x(d => x(d.data.date))
      .y0(d => y(d[0]))
      .y1(d => y(d[1]));

    const midline = d3.line()
      .curve(d3.curveBasis)
      .x(d => x(d.data.date))
      .y(d => y((d[0] + d[1]) / 2));

    const svg = d3.select(d3Ref.current)
      .append("svg")
      .attr("width", width)
      .attr("height", height)
      .style("background", THEMES[theme].bg);

    // title
    svg.append("text")
      .attr("x", width / 2)
      .attr("y", 28)
      .attr("text-anchor", "middle")
      .attr("font-weight", 700)
      .attr("fill", THEMES[theme].text)
      .text("U.S. Population by State (Normalized)");

    svg.append("g")
      .attr("fill-opacity", 0.85)
      .selectAll("path")
      .data(series)
      .join("path")
      .attr("fill", d => color(d.key))
      .attr("d", area);

    svg.append("g")
      .attr("fill", "none")
      .attr("stroke-width", 0.6)
      .attr("stroke-opacity", 0.7)
      .selectAll("path")
      .data(series)
      .join("path")
      .attr("stroke", d => d3.color(color(d.key)).darker(0.8))
      .attr("d", midline);

    svg.append("g")
      .style("font", "10px sans-serif")
      .style("pointer-events", "none")
      .selectAll("text")
      .data(series)
      .join("text")
      .attr("fill", d => d3.color(color(d.key)).darker(1))
      .attr("x", d => x(d[Math.floor(d.length * 0.65)].data.date))
      .attr("y", d => y((d[Math.floor(d.length * 0.65)][0] + d[Math.floor(d.length * 0.65)][1]) / 2))
      .attr("dy", "0.35em")
      .text(d => d.key);

    svg.append("g")
      .attr("transform", `translate(0,${height - margin.bottom})`)
      .call(d3.axisBottom(x))
      .call(g => g.select(".domain").remove())
      .attr("color", THEMES[theme].text);

    svg.append("g")
      .attr("transform", `translate(${margin.left},0)`)
      .call(d3.axisLeft(y).ticks(10, "%"))
      .call(g => g.select(".domain").remove())
      .attr("color", THEMES[theme].text);
  }

  /* ===================== TRUE 3D ===================== */
  function render3D(data, keys) {
    const width = 928;
    const height = 720;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(THEMES[theme].threeBg);

    const camera = new THREE.PerspectiveCamera(45, width / height, 1, 4000);
    camera.position.set(0, 80, 220);
    camera.lookAt(0, 40, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    threeRef.current.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    scene.add(new THREE.DirectionalLight(0xffffff, 1));

    const axes = new THREE.AxesHelper(60);
    axes.position.set(0, 20, 0);
    scene.add(axes);

    const dates = data.map(d => +d.date);

    const xScale = d3.scaleLinear()
      .domain([0, dates.length])
      .range([-50, 50]);

    const zScale = d3.scaleBand()
      .domain(keys)
      .range([-25, 25]);

    const color = d3.scaleOrdinal()
      .domain(keys)
      .range(COLOR_SCHEMES[colors]);

    const totals = data.map(d =>
      d3.sum(keys, k => d[k])
    );

    keys.forEach(key => {
      let cumulative = 0;

      data.forEach((d, i) => {
        const value = d[key] / totals[i];

        const geometry = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(
            xScale(i),
            cumulative * 40,
            zScale(key)
          ),
          new THREE.Vector3(
            xScale(i),
            (cumulative + value) * 40,
            zScale(key)
          )
        ]);

        cumulative += value;

        const material = new THREE.LineBasicMaterial({
          color: new THREE.Color(color(key))
        });

        scene.add(new THREE.Line(geometry, material));
      });
    });

    const animate = () => {
      requestAnimationFrame(animate);
      scene.rotation.y += 0.002;
      renderer.render(scene, camera);
    };
    animate();
  }

  /* ===================== UI ===================== */
  return (
    <div className="bg-white p-6 rounded shadow">

      {/* CONTROLS */}
      <div style={{ display: "flex", gap: 16, marginBottom: 12 }}>
        <div>
          <label>View: </label>
          <select value={view} onChange={e => setView(e.target.value)}>
            <option value="2D">2D</option>
            <option value="3D">3D</option>
          </select>
        </div>

        <div>
          <label>Theme: </label>
          <select value={theme} onChange={e => setTheme(e.target.value)}>
            {Object.keys(THEMES).map(t => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>

        <div>
          <label>Colors: </label>
          <select value={colors} onChange={e => setColors(e.target.value)}>
            {Object.keys(COLOR_SCHEMES).map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>

      {/* SINGLE CONTAINER */}
      {view === "2D"
        ? <div ref={d3Ref}></div>
        : <div ref={threeRef}></div>}
    </div>
  );
}