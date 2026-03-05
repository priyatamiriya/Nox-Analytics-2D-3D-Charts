import { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import * as THREE from "three";

/* ================= THEMES ================= */
const THEMES = {
  Light: { bg: "#ffffff", text: "#111", threeBg: 0xffffff },
  Dark: { bg: "#020617", text: "#ffffff", threeBg: 0x020617 }
};

const COLOR_THEMES = {
  Orange: ["#fff5eb","#fee6ce","#fdd0a2","#fdae6b","#fd8d3c","#f16913","#d94801","#8c2d04"],
  Blue: ["#eff6ff","#dbeafe","#bfdbfe","#93c5fd","#60a5fa","#3b82f6","#2563eb","#1e40af"],
  Purple: ["#f5f3ff","#ede9fe","#ddd6fe","#c4b5fd","#a78bfa","#8b5cf6","#6d28d9","#4c1d95"]
};

export default function HorizonChart() {
  const d3Ref = useRef(null);
  const threeRef = useRef(null);

  const [view, setView] = useState("2D");
  const [theme, setTheme] = useState("Light");
  const [color, setColor] = useState("Orange");

  /* ======================= 2D HORIZON ======================= */
  useEffect(() => {
    if (view !== "2D") return;

    const containerWidth = d3Ref.current.parentElement.clientWidth;
    const width = containerWidth - 40;
    const bands = 6;
    const size = 30;
    const marginTop = 40;

    d3.select(d3Ref.current).selectAll("*").remove();

    d3.csv("/traffic.csv", d => ({
      date: new Date(d.date),
      name: d.name,
      value: +d.value
    })).then(raw => {

      const data = raw.filter(d => !isNaN(d.value));

      if (!data.length) return;

      const series = d3.rollup(
        data,
        v => v.sort((a, b) => a.date - b.date),
        d => d.name
      );

      const height = series.size * size + marginTop;

      const x = d3.scaleUtc()
        .domain(d3.extent(data, d => d.date))
        .range([0, width]);

      const yMax = d3.max(data, d => d.value) || 0;

      const y = d3.scaleLinear()
        .domain([0, yMax])
        .range([size, 0]);

      const area = d3.area()
        .x(d => x(d.date))
        .y0(size)
        .y1(d => y(d.value));

      const svg = d3.select(d3Ref.current)
        .append("svg")
        .attr("width", width)
        .attr("height", height)
        .style("background", THEMES[theme].bg);

      svg.append("text")
        .attr("x", width / 2)
        .attr("y", 20)
        .attr("text-anchor", "middle")
        .attr("font-weight", "bold")
        .attr("fill", THEMES[theme].text)
        .text("Traffic Horizon Chart (2D)");

      const g = svg.append("g")
        .attr("transform", `translate(0,${marginTop})`)
        .selectAll("g")
        .data(Array.from(series))
        .join("g")
        .attr("transform", (_, i) => `translate(0, ${i * size})`);

      g.append("path")
        .attr("d", ([, values]) => area(values))
        .attr("fill", COLOR_THEMES[color][4])
        .attr("opacity", 0.8);

      g.append("text")
        .attr("x", 5)
        .attr("y", size / 2)
        .attr("dy", "0.35em")
        .attr("fill", THEMES[theme].text)
        .text(([name]) => name);
    });

  }, [view, theme, color]);

  /* ======================= REAL 3D HORIZON ======================= */
  useEffect(() => {
    if (view !== "3D") return;

    threeRef.current.innerHTML = "";

    const containerWidth = threeRef.current.parentElement.clientWidth;
    const width = containerWidth - 40;
    const height = 400;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(THEMES[theme].threeBg);

    const camera = new THREE.PerspectiveCamera(45, width / height, 1, 2000);
    camera.position.set(0, 80, 150);
    camera.lookAt(0, 30, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    threeRef.current.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.8));

    // Load CSV again for 3D
    d3.csv("/traffic.csv", d => ({
      date: new Date(d.date),
      value: +d.value
    })).then(data => {

      const valid = data.filter(d => !isNaN(d.value));
      if (!valid.length) return;

      const yMax = d3.max(valid, d => d.value);

      valid.forEach((d, i) => {
        const geometry = new THREE.BoxGeometry(1, d.value / yMax * 40, 4);
        const material = new THREE.MeshStandardMaterial({
          color: COLOR_THEMES[color][i % 6]
        });
        const cube = new THREE.Mesh(geometry, material);

        cube.position.x = i * 1.5 - 50;
        cube.position.y = geometry.parameters.height / 2;
        cube.position.z = 0;

        scene.add(cube);
      });

      const animate = () => {
        requestAnimationFrame(animate);
        scene.rotation.y += 0.003;
        renderer.render(scene, camera);
      };

      animate();
    });

    return () => renderer.dispose();

  }, [view, theme, color]);

  return (
    <div className="bg-white p-6 rounded shadow overflow-hidden">

      <h2 style={{
        textAlign: "center",
        fontWeight: 700,
        marginBottom: 14,
        color: THEMES[theme].text
      }}>
        Traffic Horizon Chart – {view}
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
          {Object.keys(COLOR_THEMES).map(c => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>

      {view === "2D" && <div ref={d3Ref} />}
      {view === "3D" && <div ref={threeRef} />}

    </div>
  );
}