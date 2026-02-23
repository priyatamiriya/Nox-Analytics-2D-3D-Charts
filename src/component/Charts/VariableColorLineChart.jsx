import { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import * as THREE from "three";

/* ================= THEMES ================= */
const THEMES = {
  Light: { bg: "#ffffff", text: "#111111" },
  Dark: { bg: "#020617", text: "#ffffff" }
};

const COLOR_THEMES = {
  Blue: "#2563eb",
  Teal: "#14b8a6",
  Orange: "#f97316",
  Purple: "#7c3aed",
  Slate: "#475569"
};

export default function VariableColorChart() {
  const svgRef = useRef(null);
  const threeRef = useRef(null);

  const [view, setView] = useState("2D");
  const [theme, setTheme] = useState("Light");
  const [color, setColor] = useState("Blue");

  /* ===================== 2D (React + D3) ===================== */
  useEffect(() => {
    if (view !== "2D") return;

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const width = 1000;
    const height = 500;
    const margin = { top: 60, right: 30, bottom: 40, left: 60 };

    d3.csv("/fcm.csv").then(data => {
      data.forEach(d => {
        d.date = new Date(d.date);
        d.temperature = +d.temperature;
      });

      const x = d3.scaleUtc()
        .domain(d3.extent(data, d => d.date))
        .range([margin.left, width - margin.right]);

      const y = d3.scaleLinear()
        .domain(d3.extent(data, d => d.temperature))
        .nice()
        .range([height - margin.bottom, margin.top]);

      svg
        .attr("width", width)
        .attr("height", height)
        .style("background", THEMES[theme].bg);

      svg.append("g")
        .attr("transform", `translate(0,${height - margin.bottom})`)
        .call(d3.axisBottom(x))
        .attr("color", THEMES[theme].text);

      svg.append("g")
        .attr("transform", `translate(${margin.left},0)`)
        .call(d3.axisLeft(y))
        .attr("color", THEMES[theme].text);

      const line = d3.line()
        .x(d => x(d.date))
        .y(d => y(d.temperature));

      svg.append("path")
        .datum(data)
        .attr("fill", "none")
        .attr("stroke", COLOR_THEMES[color])
        .attr("stroke-width", 3)
        .attr("d", line);

      svg.selectAll("text.val")
        .data(data)
        .join("text")
        .attr("class", "val")
        .attr("x", d => x(d.date))
        .attr("y", d => y(d.temperature) - 10)
        .attr("text-anchor", "middle")
        .attr("font-size", 11)
        .attr("fill", THEMES[theme].text)
        .text(d => d.temperature);
    });

  }, [view, theme, color]);

  /* ===================== TRUE 3D (Three.js) ===================== */
  useEffect(() => {
    if (view !== "3D") return;

    threeRef.current.innerHTML = "";

    const width = 1000;
    const height = 500;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(THEMES[theme].bg);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 15, 35);
    camera.lookAt(0, 5, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    threeRef.current.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    const light = new THREE.DirectionalLight(0xffffff, 1);
    light.position.set(10, 20, 10);
    scene.add(light);

    const axes = new THREE.AxesHelper(15);
    axes.position.set(0, 5, 0);
    scene.add(axes);

    d3.csv("/fcm.csv").then(data => {
      data.forEach(d => {
        d.temperature = +d.temperature;
      });

      const xScale = d3.scalePoint()
        .domain(data.map(d => d.date))
        .range([-15, 15]);

      const zScale = d3.scaleLinear()
        .domain(d3.extent(data, d => d.temperature))
        .range([-8, 8]);

      for (let i = 0; i < data.length - 1; i++) {
        const p1 = data[i];
        const p2 = data[i + 1];

        const geometry = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(xScale(p1.date), 5, zScale(p1.temperature)),
          new THREE.Vector3(xScale(p2.date), 5, zScale(p2.temperature))
        ]);

        const material = new THREE.LineBasicMaterial({
          color: new THREE.Color(COLOR_THEMES[color])
        });

        const line = new THREE.Line(geometry, material);
        scene.add(line);
      }
    });

    const animate = () => {
      requestAnimationFrame(animate);
      scene.rotation.y += 0.004;
      renderer.render(scene, camera);
    };
    animate();

    return () => renderer.dispose();

  }, [view, theme, color]);

  /* ===================== UI ===================== */
  return (
    <div className="bg-white p-6 rounded shadow">
      <h2 style={{ fontWeight: 700, marginBottom: 12 }}>
        Variable Color Chart 
      </h2>

      <div style={{ display: "flex", gap: 20, marginBottom: 15 }}>
        <div>
          <label style={{ fontWeight: 600 }}>View: </label>
          <select value={view} onChange={e => setView(e.target.value)}>
            <option value="2D">2D</option>
            <option value="3D">3D</option>
          </select>
        </div>

        <div>
          <label style={{ fontWeight: 600 }}>Theme: </label>
          <select value={theme} onChange={e => setTheme(e.target.value)}>
            {Object.keys(THEMES).map(t => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>

        <div>
          <label style={{ fontWeight: 600 }}>Color: </label>
          <select value={color} onChange={e => setColor(e.target.value)}>
            {Object.keys(COLOR_THEMES).map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>

      {view === "2D" && <svg ref={svgRef} />}
      {view === "3D" && <div ref={threeRef} />}
    </div>
  );
};