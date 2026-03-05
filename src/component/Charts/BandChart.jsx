import React, { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import * as THREE from "three";

/* ================= THEMES & COLORS ================= */
const THEMES = {
  Light: { bg: "#ffffff", text: "#111", threeBg: 0xffffff },
  Dark: { bg: "#020617", text: "#ffffff", threeBg: 0x020617 }
};

const COLORS = {
  SteelBlue: "steelblue",
  Orange: "#f97316",
  Purple: "#7c3aed",
  Teal: "#14b8a6",
  Green: "#22c55e"
};

export default function BandChart() {
  const svgRef = useRef(null);
  const threeRef = useRef(null);

  const [view, setView] = useState("2D");
  const [theme, setTheme] = useState("Light");
  const [color, setColor] = useState("SteelBlue");

  /* ======================= 2D BAND CHART ======================= */
  useEffect(() => {
    if (view !== "2D") return;

    let isActive = true; // 🔑 async cancel → no double render
    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    d3.csv("/temp.csv", d => ({
      date: new Date(d.date),
      low: +d.low,
      high: +d.high
    })).then(data => {
      if (!isActive) return;

      data = data.filter(d =>
        d.date instanceof Date &&
        !isNaN(d.low) &&
        !isNaN(d.high)
      );

      const width = 928;
      const height = 560;
      const margin = { top: 40, right: 30, bottom: 40, left: 60 };

      svg
        .attr("width", width)
        .attr("height", height)
        .style("background", THEMES[theme].bg);

      // TITLE
      svg.append("text")
        .attr("x", width / 2)
        .attr("y", 22)
        .attr("text-anchor", "middle")
        .attr("font-size", 16)
        .attr("font-weight", 600)
        .attr("fill", THEMES[theme].text)
        .text("Temperature Range – Band Chart");

      const x = d3.scaleUtc()
        .domain(d3.extent(data, d => d.date))
        .range([margin.left, width - margin.right]);

      const y = d3.scaleLinear()
        .domain([d3.min(data, d => d.low), d3.max(data, d => d.high)])
        .nice()
        .range([height - margin.bottom, margin.top]);

      const area = d3.area()
        .curve(d3.curveStep)
        .x(d => x(d.date))
        .y0(d => y(d.low))
        .y1(d => y(d.high));

      // BAND
      svg.append("path")
        .datum(data)
        .attr("fill", COLORS[color])
        .attr("opacity", 0.85)
        .attr("d", area);

      // X AXIS
      svg.append("g")
        .attr("transform", `translate(0,${height - margin.bottom})`)
        .call(d3.axisBottom(x))
        .call(g => g.select(".domain").remove())
        .attr("color", THEMES[theme].text);

      // Y AXIS
      svg.append("g")
        .attr("transform", `translate(${margin.left},0)`)
        .call(d3.axisLeft(y))
        .call(g => g.select(".domain").remove())
        .attr("color", THEMES[theme].text);
    });

    return () => { isActive = false; };
  }, [view, theme, color]);



  /* ======================= TRUE 3D BAND CHART ======================= */
  useEffect(() => {
    if (view !== "3D") return;

    threeRef.current.innerHTML = "";

    const width = 928;
    const height = 560;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(THEMES[theme].threeBg);

    const camera = new THREE.PerspectiveCamera(45, width / height, 1, 2000);
    camera.position.set(0, 80, 150);
    camera.lookAt(0, 30, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    threeRef.current.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.8));
    scene.add(new THREE.AxesHelper(80)); // X(red) Y(green) Z(blue)

    d3.csv("/temp.csv", d => ({
      date: new Date(d.date),
      low: +d.low,
      high: +d.high
    })).then(data => {

      data = data.filter(d =>
        d.date instanceof Date &&
        !isNaN(d.low) &&
        !isNaN(d.high)
      );

      const zScale = d3.scaleLinear()
        .domain([0, d3.max(data, d => d.high - d.low)])
        .range([2, 30]);

      data.forEach((d, i) => {
        const range = d.high - d.low;

        const geometry = new THREE.BoxGeometry(
          0.8,           // X
          range / 3,     // Y (height)
          zScale(range)  // Z (depth)
        );

        const material = new THREE.MeshStandardMaterial({
          color: new THREE.Color(COLORS[color])
        });

        const box = new THREE.Mesh(geometry, material);

        box.position.set(
          i * 1.0 - data.length * 0.5,
          range / 6,
          0
        );

        scene.add(box);
      });
    });

    const animate = () => {
      requestAnimationFrame(animate);
      scene.rotation.y += 0.002;
      renderer.render(scene, camera);
    };
    animate();

    return () => renderer.dispose();
  }, [view, theme, color]);



  return (
    <div className="bg-white p-6 rounded shadow">

      <h2 style={{
        textAlign: "center",
        fontWeight: 700,
        marginBottom: 14,
        color: THEMES[theme].text
      }}>
        Band Chart – 2D & True 3D
      </h2>

      <div style={{ display: "flex", gap: 20, marginBottom: 12 }}>
        <select value={view} onChange={e => setView(e.target.value)}>
          <option value="2D">2D</option>
          <option value="3D">3D</option>
        </select>

        <select value={theme} onChange={e => setTheme(e.target.value)}>
          {Object.keys(THEMES).map(t => (
            <option key={t}>{t}</option>
          ))}
        </select>

        <select value={color} onChange={e => setColor(e.target.value)}>
          {Object.keys(COLORS).map(c => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>

      {view === "2D" && <svg ref={svgRef}></svg>}
      {view === "3D" && <div ref={threeRef}></div>}
    </div>
  );
}