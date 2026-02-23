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
  Crimson: "#dc2626"
};

export default function NZTouristsChart() {
  const svgRef = useRef();
  const threeRef = useRef();

  const [scaleType, setScaleType] = useState("linear");
  const [view, setView] = useState("2D");
  const [theme, setTheme] = useState("Light");
  const [color, setColor] = useState("SteelBlue");

  /* ======================= 2D (ORIGINAL LOGIC PRESERVED) ======================= */
  useEffect(() => {
    if (view !== "2D") return;

    d3.csv("/nz-tourists@1.csv", d => ({
      date: new Date(d.date),
      value: +d.value
    })).then(data => {

      data = data.filter(d => !isNaN(d.date) && d.value > 0);

      const width = 928;
      const height = 500;
      const margin = { top: 20, right: 30, bottom: 40, left: 55 };

      d3.select(svgRef.current).selectAll("*").remove();

      const x = d3.scaleTime()
        .domain(d3.extent(data, d => d.date))
        .range([margin.left, width - margin.right]);

      const yLinear = d3.scaleLinear()
        .domain([0, d3.max(data, d => d.value)])
        .nice()
        .range([height - margin.bottom, margin.top]);

      const yLog = d3.scaleLog()
        .domain([
          d3.min(data, d => d.value),
          d3.max(data, d => d.value)
        ])
        .range([height - margin.bottom, margin.top]);

      const y = scaleType === "linear" ? yLinear : yLog;

      const svg = d3.select(svgRef.current)
        .append("svg")
        .attr("width", width)
        .attr("height", height)
        .style("background", THEMES[theme].bg);

      svg.append("g")
        .attr("transform", `translate(0,${height - margin.bottom})`)
        .call(d3.axisBottom(x))
        .call(g => g.select(".domain").remove())
        .attr("color", THEMES[theme].text);

      svg.append("g")
        .attr("transform", `translate(${margin.left},0)`)
        .call(
          d3.axisLeft(y)
            .ticks(height / 80)
            .tickFormat(scaleType === "log" ? d3.format(",") : null)
        )
        .call(g => g.select(".domain").remove())
        .attr("color", THEMES[theme].text);

      svg.append("text")
        .attr("x", -margin.left)
        .attr("y", 14)
        .attr("fill", THEMES[theme].text)
        .attr("text-anchor", "start")
        .text("↑ Visitors per month");

      svg.append("path")
        .datum(data)
        .attr("fill", "none")
        .attr("stroke", COLORS[color])
        .attr("stroke-width", 2)
        .attr("stroke-linejoin", "round")
        .attr("stroke-linecap", "round")
        .attr("d",
          d3.line()
            .x(d => x(d.date))
            .y(d => y(d.value))
        );
    });

  }, [scaleType, view, theme, color]);


  /* ======================= TRUE 3D VERSION ======================= */
  useEffect(() => {
    if (view !== "3D") return;

    threeRef.current.innerHTML = "";

    const width = 928;
    const height = 500;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(THEMES[theme].threeBg);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 2000);
    camera.position.set(0, 20, 60);
    camera.lookAt(0, 5, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    threeRef.current.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    scene.add(new THREE.DirectionalLight(0xffffff, 1));

    const axes = new THREE.AxesHelper(30);
    axes.position.set(0, 5, 0);
    scene.add(axes);

    d3.csv("/nz-tourists@1.csv", d => ({
      date: new Date(d.date),
      value: +d.value
    })).then(data => {

      data = data.filter(d => !isNaN(d.date) && d.value > 0);

      const xScale = d3.scaleLinear()
        .domain(d3.extent(data, d => d.date))
        .range([-30, 30]);

      const yScale = d3.scaleLinear()
        .domain([0, d3.max(data, d => d.value)])
        .range([0, 20]);

      const zScale = d3.scaleLinear()
        .domain(d3.extent(data, d => d.value))
        .range([-10, 10]);

      for (let i = 0; i < data.length - 1; i++) {

        const p1 = data[i];
        const p2 = data[i + 1];

        const geometry = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(
            xScale(p1.date),
            yScale(p1.value),
            0
          ),
          new THREE.Vector3(
            xScale(p2.date),
            yScale(p2.value),
            zScale(p2.value)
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
        New Zealand Tourists (1921–2018)
      </h2>

      {/* ===== DROPDOWNS ===== */}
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

      {/* ===== SCALE RADIO ===== */}
      {view === "2D" && (
        <div style={{ marginBottom: 12 }}>
          <label>
            <input
              type="radio"
              value="linear"
              checked={scaleType === "linear"}
              onChange={() => setScaleType("linear")}
            /> Linear
          </label>

          <label style={{ marginLeft: 16 }}>
            <input
              type="radio"
              value="log"
              checked={scaleType === "log"}
              onChange={() => setScaleType("log")}
            /> Log
          </label>
        </div>
      )}

      {view === "2D" && <div ref={svgRef}></div>}
      {view === "3D" && <div ref={threeRef}></div>}
    </div>
  );
}