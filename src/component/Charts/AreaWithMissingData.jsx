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

export default function AreaWithMissingData() {
  const svgRef = useRef(null);
  const threeRef = useRef(null);

  const [view, setView] = useState("2D");
  const [theme, setTheme] = useState("Light");
  const [color, setColor] = useState("SteelBlue");

  /* ======================= 2D AREA (D3) ======================= */
  useEffect(() => {
    if (view !== "2D") return;

    d3.select(svgRef.current).selectAll("*").remove();

    d3.csv("/aapl.csv", d => ({
      date: new Date(d.date),
      close: +d.close
    })).then(data => {

      data = data.map(d => ({
        ...d,
        close: d.date.getUTCMonth() < 3 ? NaN : d.close
      }));

      const width = 928;
      const height = 500;
      const margin = { top: 30, right: 30, bottom: 40, left: 50 };

      const svg = d3.select(svgRef.current)
        .append("svg")
        .attr("width", width)
        .attr("height", height)
        .style("background", THEMES[theme].bg);

      /* TITLE */
      svg.append("text")
        .attr("x", width / 2)
        .attr("y", 22)
        .attr("text-anchor", "middle")
        .attr("font-size", 16)
        .attr("font-weight", 600)
        .attr("fill", THEMES[theme].text)
        .text("Area Chart with Missing Data");

      const x = d3.scaleUtc()
        .domain(d3.extent(data, d => d.date))
        .range([margin.left, width - margin.right]);

      const y = d3.scaleLinear()
        .domain([0, d3.max(data, d => d.close || 0)])
        .nice()
        .range([height - margin.bottom, margin.top]);

      const area = d3.area()
        .defined(d => !isNaN(d.close))
        .x(d => x(d.date))
        .y0(y(0))
        .y1(d => y(d.close));

      svg.append("path")
        .datum(data)
        .attr("fill", COLORS[color])
        .attr("opacity", 0.85)
        .attr("d", area);

      svg.append("g")
        .attr("transform", `translate(0,${height - margin.bottom})`)
        .call(d3.axisBottom(x))
        .call(g => g.select(".domain").remove())
        .attr("color", THEMES[theme].text);

      svg.append("g")
        .attr("transform", `translate(${margin.left},0)`)
        .call(d3.axisLeft(y))
        .call(g => g.select(".domain").remove())
        .attr("color", THEMES[theme].text);
    });

  }, [view, theme, color]);

  /* ======================= 3D AREA (THREE) ======================= */
  useEffect(() => {
    if (view !== "3D") return;

    threeRef.current.innerHTML = "";

    const width = 928;
    const height = 500;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(THEMES[theme].threeBg);

    const camera = new THREE.PerspectiveCamera(45, width / height, 1, 2000);
    camera.position.set(0, 25, 60);
    camera.lookAt(0, 12, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    threeRef.current.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    scene.add(new THREE.DirectionalLight(0xffffff, 1));

    d3.csv("/aapl.csv", d => ({
      date: new Date(d.date),
      close: +d.close
    })).then(data => {

      data = data.filter(d => !isNaN(d.close));

      const shape = new THREE.Shape();

      data.forEach((d, i) => {
        const x = i * 0.6;
        const y = d.close / 25;
        if (i === 0) shape.moveTo(x, 0);
        shape.lineTo(x, y);
      });

      shape.lineTo(data.length * 0.6, 0);

      const geometry = new THREE.ExtrudeGeometry(shape, {
        depth: 8,
        bevelEnabled: false
      });

      const material = new THREE.MeshStandardMaterial({
        color: COLORS[color]
      });

      const mesh = new THREE.Mesh(geometry, material);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.x = -data.length * 0.3;

      scene.add(mesh);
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

      <h2 style={{ textAlign: "center", fontWeight: 700, marginBottom: 14 }}>
        Apple Stock – Area Chart with Missing Data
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

      {view === "2D" && <div ref={svgRef} />}
      {view === "3D" && <div ref={threeRef} />}
    </div>
  );
}