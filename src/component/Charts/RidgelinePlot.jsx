import React, { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import * as THREE from "three";

const THEMES = {
  Light: { bg: "#ffffff", text: "#111", threeBg: 0xffffff },
  Dark: { bg: "#020617", text: "#ffffff", threeBg: 0x020617 }
};

const COLORS = {
  Blue: { fill: "#c7d7e6", stroke: "#3b5b7a" },
  Purple: { fill: "#e9d5ff", stroke: "#7c3aed" },
  Teal: { fill: "#ccfbf1", stroke: "#0f766e" },
  Orange: { fill: "#fed7aa", stroke: "#ea580c" }
};

export default function RidgelinePlot() {
  const svgRef = useRef(null);
  const threeRef = useRef(null);

  const [view, setView] = useState("2D");
  const [theme, setTheme] = useState("Light");
  const [color, setColor] = useState("Blue");

  /* ======================= 2D RIDGELINE ======================= */
  useEffect(() => {
    if (view !== "2D") return;

    let isActive = true;
    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    d3.csv("/traffic.csv", d => ({
      date: new Date(d.date),   // ✅ FIX
      name: d.name,
      value: +d.value
    })).then(raw => {
      if (!isActive) return;

      const traffic = raw.filter(
        d => d.date instanceof Date && !isNaN(d.date) && Number.isFinite(d.value)
      );

      if (traffic.length === 0) {
        console.error("No valid data for ridgeline");
        return;
      }

      const dates = Array.from(
        new Set(traffic.map(d => +d.date))
      ).sort(d3.ascending).map(d => new Date(d));

      const series = d3.groups(traffic, d => d.name).map(
        ([name, values]) => {
          const map = new Map(values.map(d => [+d.date, d.value]));
          return {
            name,
            values: dates.map(d => map.get(+d) ?? 0)
          };
        }
      );

      const overlap = 9;
      const width = 928;
      const height = Math.max(200, series.length * 16);
      const margin = { top: 50, right: 20, bottom: 10, left: 140 };

      svg
        .attr("width", width)
        .attr("height", height)
        .style("background", THEMES[theme].bg);

      svg.append("text")
        .attr("x", width / 2)
        .attr("y", 26)
        .attr("text-anchor", "middle")
        .attr("font-weight", 600)
        .attr("fill", THEMES[theme].text)
        .text("Traffic Ridgeline Plot");

      const x = d3.scaleTime()
        .domain(d3.extent(dates))
        .range([margin.left, width - margin.right]);

      const y = d3.scalePoint()
        .domain(series.map(d => d.name))
        .range([margin.top, height - margin.bottom]);

      const z = d3.scaleLinear()
        .domain([0, d3.max(series, d => d3.max(d.values))])
        .range([0, -overlap * y.step()]);

      const area = d3.area()
        .curve(d3.curveBasis)
        .x((d, i) => x(dates[i]))
        .y0(0)
        .y1(d => z(d));

      const line = area.lineY1();

      svg.append("g")
        .attr("transform", `translate(0,${margin.top - 10})`)
        .call(d3.axisTop(x))
        .call(g => g.select(".domain").remove())
        .attr("color", THEMES[theme].text);

      svg.append("g")
        .attr("transform", `translate(${margin.left},0)`)
        .call(d3.axisLeft(y).tickSize(0))
        .call(g => g.select(".domain").remove())
        .attr("color", THEMES[theme].text);

      const g = svg.append("g")
        .selectAll("g")
        .data(series)
        .join("g")
        .attr("transform", d => `translate(0,${y(d.name)})`);

      g.append("path")
        .attr("fill", COLORS[color].fill)
        .attr("d", d => area(d.values));

      g.append("path")
        .attr("fill", "none")
        .attr("stroke", COLORS[color].stroke)
        .attr("stroke-width", 1)
        .attr("d", d => line(d.values));
    });

    return () => { isActive = false; };
  }, [view, theme, color]);

  /* ======================= 3D RIDGELINE (unchanged logic) ======================= */
  useEffect(() => {
    if (view !== "3D") return;

    threeRef.current.innerHTML = "";

    const width = 928;
    const height = 600;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(THEMES[theme].threeBg);

    const camera = new THREE.PerspectiveCamera(45, width / height, 1, 2000);
    camera.position.set(0, 120, 220);
    camera.lookAt(0, 40, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    threeRef.current.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.9));
    scene.add(new THREE.AxesHelper(120));

    d3.csv("/traffic.csv", d => ({
      date: new Date(d.date),
      name: d.name,
      value: +d.value
    })).then(raw => {
      const traffic = raw.filter(
        d => d.date instanceof Date && !isNaN(d.date) && Number.isFinite(d.value)
      );

      const grouped = d3.groups(traffic, d => d.name);

      grouped.forEach(([name, values], idx) => {
        const shape = new THREE.Shape();

        values.forEach((d, i) => {
          const x = i * 0.8 - values.length * 0.4;
          const y = d.value / 8;
          if (i === 0) shape.moveTo(x, 0);
          shape.lineTo(x, y);
        });

        shape.lineTo(values.length * 0.8 - values.length * 0.4, 0);

        const geometry = new THREE.ExtrudeGeometry(shape, {
          depth: 6,
          bevelEnabled: false
        });

        const material = new THREE.MeshStandardMaterial({
          color: new THREE.Color(COLORS[color].stroke)
        });

        const mesh = new THREE.Mesh(geometry, material);
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.z = -idx * 10;

        scene.add(mesh);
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
        Ridgeline Plot – 2D & True 3D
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

      {view === "2D" && <svg ref={svgRef} />}
      {view === "3D" && <div ref={threeRef} />}
    </div>
  );
}