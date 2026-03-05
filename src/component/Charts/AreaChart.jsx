import React, { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import * as THREE from "three";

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

export default function AreaChart() {
  const svgRef = useRef();
  const threeRef = useRef();

  const [view, setView] = useState("2D");
  const [theme, setTheme] = useState("Light");
  const [color, setColor] = useState("SteelBlue");

  /* ======================= 2D (ORIGINAL D3 LOGIC) ======================= */
  useEffect(() => {
    if (view !== "2D") return;

    d3.csv("/aapl.csv", d => ({
      date: new Date(d.date),
      close: +d.close
    })).then(data => {

      data = data.filter(d => !isNaN(d.date) && !isNaN(d.close));

      const width = 928;
      const height = 500;
      const margin = { top: 20, right: 30, bottom: 40, left: 50 };

      d3.select(svgRef.current).selectAll("*").remove();

      const x = d3.scaleTime()
        .domain(d3.extent(data, d => d.date))
        .range([margin.left, width - margin.right]);

      const y = d3.scaleLinear()
        .domain([0, d3.max(data, d => d.close)])
        .nice()
        .range([height - margin.bottom, margin.top]);

      const area = d3.area()
        .x(d => x(d.date))
        .y0(y(0))
        .y1(d => y(d.close));

      const svg = d3.select(svgRef.current)
        .append("svg")
        .attr("width", width)
        .attr("height", height)
        .style("background", THEMES[theme].bg);

      svg.append("path")
        .datum(data)
        .attr("fill", COLORS[color])
        .attr("opacity", 0.8)
        .attr("d", area);

      svg.append("g")
        .attr("transform", `translate(0,${height - margin.bottom})`)
        .call(d3.axisBottom(x).ticks(width / 80))
        .call(g => g.select(".domain").remove())
        .attr("color", THEMES[theme].text);

      svg.append("g")
        .attr("transform", `translate(${margin.left},0)`)
        .call(d3.axisLeft(y).ticks(height / 40))
        .call(g => g.select(".domain").remove())
        .attr("color", THEMES[theme].text)
        .call(g =>
          g.selectAll(".tick line")
            .clone()
            .attr("x2", width - margin.left - margin.right)
            .attr("stroke-opacity", 0.1)
        )
        .call(g =>
          g.append("text")
            .attr("x", -margin.left)
            .attr("y", 12)
            .attr("fill", THEMES[theme].text)
            .attr("text-anchor", "start")
            .attr("font-weight", 500)
            .text("↑ Daily close ($)")
        );
    });
  }, [view, theme, color]);



  /* ======================= TRUE 3D AREA (Three.js) ======================= */
  useEffect(() => {
    if (view !== "3D") return;

    threeRef.current.innerHTML = "";

    const width = 928;
    const height = 500;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(THEMES[theme].threeBg);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 2000);
    camera.position.set(0, 25, 60);
    camera.lookAt(0, 10, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    threeRef.current.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    scene.add(new THREE.DirectionalLight(0xffffff, 1));

    const axes = new THREE.AxesHelper(30);
    axes.position.set(0, 10, 0);
    scene.add(axes);

    d3.csv("/aapl.csv", d => ({
      date: new Date(d.date),
      close: +d.close
    })).then(data => {

      data = data.filter(d => !isNaN(d.date) && !isNaN(d.close));

      const xScale = d3.scaleLinear()
        .domain(d3.extent(data, d => d.date))
        .range([-30, 30]);

      const yScale = d3.scaleLinear()
        .domain([0, d3.max(data, d => d.close)])
        .range([0, 20]);

      const zScale = d3.scaleLinear()
        .domain([0, d3.max(data, d => d.close)])
        .range([-8, 8]);

      for (let i = 0; i < data.length - 1; i++) {
        const p1 = data[i];
        const p2 = data[i + 1];

        const geometry = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(
            xScale(p1.date),
            yScale(p1.close),
            0
          ),
          new THREE.Vector3(
            xScale(p2.date),
            yScale(p2.close),
            zScale(p2.close)
          )
        ]);

        const material = new THREE.LineBasicMaterial({
          color: new THREE.Color(COLORS[color])
        });

        scene.add(new THREE.Line(geometry, material));
      }
    });

    const animate = () => {
      requestAnimationFrame(animate);
      scene.rotation.y += 0.003;
      renderer.render(scene, camera);
    };
    animate();

    return () => renderer.dispose();
  }, [view, theme, color]);



  return (
    <div className="bg-white p-6 rounded shadow">

      {/* ===== TITLE ===== */}
      <h2 style={{
        textAlign: "center",
        fontWeight: 700,
        marginBottom: 14
      }}>
        Apple Stock Price – Area Chart 
      </h2>

      {/* ===== CONTROLS ===== */}
      <div style={{ display: "flex", gap: 20, marginBottom: 12 }}>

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
            {Object.keys(COLORS).map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>

      {view === "2D" && <div ref={svgRef}></div>}
      {view === "3D" && <div ref={threeRef}></div>}
    </div>
  );
}