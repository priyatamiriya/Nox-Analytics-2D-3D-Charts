import React, { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import * as THREE from "three";

const THEMES = {
  Light: { bg: "#ffffff", text: "#111", threeBg: 0xffffff },
  Dark: { bg: "#020617", text: "#ffffff", threeBg: 0x020617 }
};

const COLOR_SCHEMES = {
  Tableau: d3.schemeTableau10,
  Category10: d3.schemeCategory10,
  Accent: d3.schemeAccent
};

export default function NormalizedStackedAreaChart() {
  const d3Ref = useRef(null);
  const threeRef = useRef(null);

  const [view, setView] = useState("2D");
  const [theme, setTheme] = useState("Light");
  const [colors, setColors] = useState("Tableau");

  /* ===================== MAIN EFFECT ===================== */
  useEffect(() => {
    // cleanup (prevents double)
    if (d3Ref.current) {
      d3.select(d3Ref.current).selectAll("*").remove();
    }
    if (threeRef.current) {
      while (threeRef.current.firstChild) {
        threeRef.current.removeChild(threeRef.current.firstChild);
      }
    }

    d3.csv("/unemployment.csv", d => ({
      date: new Date(d.date),
      industry: d.industry,
      unemployed: +d.unemployed
    })).then(raw => {
      const data = raw.filter(
        d => d.date instanceof Date && !isNaN(d.unemployed)
      );

      if (view === "2D") {
        render2D(data);
      } else {
        render3D(data);
      }
    });

  }, [view, theme, colors]);

  /* ===================== 2D (ORIGINAL LOGIC) ===================== */
  function render2D(data) {
    const width = 928;
    const height = 500;
    const margin = { top: 50, right: 20, bottom: 30, left: 60 };

    const industries = Array.from(d3.union(data.map(d => d.industry)));

    const series = d3.stack()
      .offset(d3.stackOffsetExpand)
      .keys(industries)
      .value(([, D], key) => D.get(key)?.unemployed || 0)
      (d3.index(data, d => d.date, d => d.industry));

    const x = d3.scaleUtc()
      .domain(d3.extent(data, d => d.date))
      .range([margin.left, width - margin.right]);

    const y = d3.scaleLinear()
      .domain([0, 1])
      .range([height - margin.bottom, margin.top]);

    const color = d3.scaleOrdinal()
      .domain(industries)
      .range(COLOR_SCHEMES[colors]);

    const area = d3.area()
      .x(d => x(d.data[0]))
      .y0(d => y(d[0]))
      .y1(d => y(d[1]));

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
      .text("Normalized Stacked Area – Unemployment by Industry");

    svg.append("g")
      .selectAll("path")
      .data(series)
      .join("path")
      .attr("fill", d => color(d.key))
      .attr("d", area)
      .append("title")
      .text(d => d.key);

    svg.append("g")
      .attr("transform", `translate(0,${height - margin.bottom})`)
      .call(d3.axisBottom(x).tickSizeOuter(0))
      .call(g => g.select(".domain").remove())
      .attr("color", THEMES[theme].text);

    svg.append("g")
      .attr("transform", `translate(${margin.left},0)`)
      .call(d3.axisLeft(y).ticks(height / 80, "%"))
      .call(g => g.select(".domain").remove())
      .attr("color", THEMES[theme].text);
  }

  /* ===================== TRUE 3D ===================== */
  function render3D(data) {
    const width = 928;
    const height = 500;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(THEMES[theme].threeBg);

    const camera = new THREE.PerspectiveCamera(45, width / height, 1, 3000);
    camera.position.set(0, 60, 150);
    camera.lookAt(0, 30, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    threeRef.current.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    scene.add(new THREE.DirectionalLight(0xffffff, 1));

    const axes = new THREE.AxesHelper(40);
    axes.position.set(0, 20, 0);
    scene.add(axes);

    const industries = Array.from(d3.union(data.map(d => d.industry)));
    const dates = Array.from(d3.union(data.map(d => +d.date))).sort();
    const grouped = d3.index(data, d => +d.date, d => d.industry);

    const xScale = d3.scaleLinear()
      .domain([0, dates.length])
      .range([-40, 40]);

    const zScale = d3.scaleBand()
      .domain(industries)
      .range([-20, 20]);

    const color = d3.scaleOrdinal()
      .domain(industries)
      .range(COLOR_SCHEMES[colors]);

    industries.forEach(ind => {
      let cumulative = Array(dates.length).fill(0);

      dates.forEach((date, i) => {
        const value = grouped.get(date)?.get(ind)?.unemployed || 0;

        const geometry = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(
            xScale(i),
            cumulative[i],
            zScale(ind)
          ),
          new THREE.Vector3(
            xScale(i),
            cumulative[i] + value / 10000, // normalized height
            zScale(ind)
          )
        ]);

        cumulative[i] += value / 10000;

        const material = new THREE.LineBasicMaterial({
          color: new THREE.Color(color(ind))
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