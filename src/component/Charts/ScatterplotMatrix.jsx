import React, { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls";

const THEMES = {
  Light: { bg: "#ffffff", text: "#111", threeBg: 0xffffff },
  Dark: { bg: "#020617", text: "#ffffff", threeBg: 0x020617 }
};

const PALETTES = {
  Category10: d3.schemeCategory10,
  Accent: d3.schemeAccent,
  Dark2: d3.schemeDark2
};

export default function ScatterplotMatrix() {
  const ref2D = useRef();
  const ref3D = useRef();

  const [view, setView] = useState("2D");
  const [theme, setTheme] = useState("Light");
  const [palette, setPalette] = useState("Category10");

  const columns = [
    "culmen_length_mm",
    "culmen_depth_mm",
    "flipper_length_mm",
    "body_mass_g"
  ];

  /* ======================= 2D MATRIX ======================= */
  useEffect(() => {
    if (view !== "2D") return;

    const containerWidth = ref2D.current.parentElement.clientWidth;
    const width = containerWidth - 40;
    const padding = 28;
    const size =
      (width - (columns.length + 1) * padding) / columns.length + padding;
    const height = width;

    d3.select(ref2D.current).selectAll("*").remove();

    d3.csv("/penguins.csv", d3.autoType).then(raw => {

      const data = raw.filter(d =>
        columns.every(c => typeof d[c] === "number" && !isNaN(d[c]))
      );

      if (!data.length) return;

      const species = [...new Set(data.map(d => d.species))];

      const x = columns.map(col =>
        d3.scaleLinear()
          .domain(d3.extent(data, d => d[col]))
          .nice()
          .range([padding / 2, size - padding / 2])
      );

      const y = x.map(s =>
        s.copy().range([size - padding / 2, padding / 2])
      );

      const color = d3.scaleOrdinal()
        .domain(species)
        .range(PALETTES[palette]);

      const svg = d3.select(ref2D.current)
        .append("svg")
        .attr("width", width)
        .attr("height", height)
        .style("background", THEMES[theme].bg)
        .style("font", "10px sans-serif");

      svg.append("text")
        .attr("x", width / 2)
        .attr("y", 20)
        .attr("text-anchor", "middle")
        .attr("font-weight", "bold")
        .attr("fill", THEMES[theme].text)
        .text("Penguins Scatterplot Matrix (2D)");

      const cell = svg.append("g")
        .selectAll("g")
        .data(d3.cross(d3.range(columns.length), d3.range(columns.length)))
        .join("g")
        .attr("transform", ([i, j]) => `translate(${i * size},${j * size})`);

      cell.append("rect")
        .attr("x", padding / 2)
        .attr("y", padding / 2)
        .attr("width", size - padding)
        .attr("height", size - padding)
        .attr("fill", "none")
        .attr("stroke", "#aaa");

      cell.each(function ([i, j]) {
        d3.select(this)
          .selectAll("circle")
          .data(data)
          .join("circle")
          .attr("cx", d => x[i](d[columns[i]]))
          .attr("cy", d => y[j](d[columns[j]]))
          .attr("r", 3)
          .attr("fill", d => color(d.species))
          .attr("fill-opacity", 0.7);
      });

    });

  }, [view, theme, palette]);

  /* ======================= 3D MATRIX ======================= */
  useEffect(() => {
    if (view !== "3D") return;

    ref3D.current.innerHTML = "";

    const containerWidth = ref3D.current.parentElement.clientWidth;
    const width = containerWidth - 40;
    const height = 500;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(THEMES[theme].threeBg);

    const camera = new THREE.PerspectiveCamera(45, width / height, 1, 2000);
    camera.position.set(200, 200, 200);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    ref3D.current.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;

    scene.add(new THREE.AmbientLight(0xffffff, 0.8));
    scene.add(new THREE.AxesHelper(200));

    d3.csv("/penguins.csv", d3.autoType).then(raw => {

      const data = raw.filter(d =>
        columns.every(c => typeof d[c] === "number" && !isNaN(d[c]))
      );

      if (!data.length) return;

      const species = [...new Set(data.map(d => d.species))];
      const color = d3.scaleOrdinal()
        .domain(species)
        .range(PALETTES[palette]);

      const xScale = d3.scaleLinear()
        .domain(d3.extent(data, d => d[columns[0]]))
        .range([-80, 80]);

      const yScale = d3.scaleLinear()
        .domain(d3.extent(data, d => d[columns[1]]))
        .range([-80, 80]);

      const zScale = d3.scaleLinear()
        .domain(d3.extent(data, d => d[columns[2]]))
        .range([-80, 80]);

      data.forEach(d => {
        const geometry = new THREE.SphereGeometry(3, 16, 16);
        const material = new THREE.MeshStandardMaterial({
          color: new THREE.Color(color(d.species))
        });

        const sphere = new THREE.Mesh(geometry, material);

        sphere.position.x = xScale(d[columns[0]]);
        sphere.position.y = yScale(d[columns[1]]);
        sphere.position.z = zScale(d[columns[2]]);

        scene.add(sphere);
      });

      camera.lookAt(0, 0, 0);

      const animate = () => {
        requestAnimationFrame(animate);
        controls.update();
        renderer.render(scene, camera);
      };

      animate();
    });

    return () => renderer.dispose();

  }, [view, theme, palette]);

  return (
    <div className="bg-white p-6 rounded shadow overflow-hidden">

      <h2 style={{
        textAlign: "center",
        fontWeight: 700,
        marginBottom: 16,
        color: THEMES[theme].text
      }}>
        Scatterplot Matrix – {view}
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

        <select value={palette} onChange={e => setPalette(e.target.value)}>
          {Object.keys(PALETTES).map(p => (
            <option key={p}>{p}</option>
          ))}
        </select>
      </div>

      {view === "2D" && <div ref={ref2D} />}
      {view === "3D" && <div ref={ref3D} />}

    </div>
  );
}