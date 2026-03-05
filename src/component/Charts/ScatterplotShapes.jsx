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

export default function ScatterplotShapes() {
  const ref2D = useRef();
  const ref3D = useRef();

  const [view, setView] = useState("2D");
  const [theme, setTheme] = useState("Light");
  const [palette, setPalette] = useState("Category10");

  /* ======================= 2D SHAPES ======================= */
  useEffect(() => {
    if (view !== "2D") return;

    const containerWidth = ref2D.current.parentElement.clientWidth;
    const width = containerWidth - 40;
    const height = 500;
    const margin = { top: 50, right: 30, bottom: 50, left: 60 };

    d3.select(ref2D.current).selectAll("*").remove();

    d3.csv("/iris.csv", d => ({
      sepalLength: +d.sepalLength,
      sepalWidth: +d.sepalWidth,
      petalLength: +d.petalLength,
      species: d.species
    })).then(raw => {

      const data = raw.filter(d =>
        !isNaN(d.sepalLength) &&
        !isNaN(d.sepalWidth) &&
        !isNaN(d.petalLength) &&
        d.species
      );

      if (!data.length) return;

      const species = Array.from(new Set(data.map(d => d.species)));

      const x = d3.scaleLinear()
        .domain(d3.extent(data, d => d.sepalLength))
        .nice()
        .range([margin.left, width - margin.right]);

      const y = d3.scaleLinear()
        .domain(d3.extent(data, d => d.sepalWidth))
        .nice()
        .range([height - margin.bottom, margin.top]);

      const color = d3.scaleOrdinal()
        .domain(species)
        .range(PALETTES[palette]);

      const shapeScale = d3.scaleOrdinal()
        .domain(species)
        .range(
          d3.symbols.slice(0, species.length).map(s =>
            d3.symbol().type(s).size(100)()
          )
        );

      const svg = d3.select(ref2D.current)
        .append("svg")
        .attr("width", width)
        .attr("height", height)
        .style("background", THEMES[theme].bg);

      // Title
      svg.append("text")
        .attr("x", width / 2)
        .attr("y", 25)
        .attr("text-anchor", "middle")
        .attr("font-weight", "bold")
        .attr("fill", THEMES[theme].text)
        .text("Iris Scatterplot (2D)");

      // Axes
      svg.append("g")
        .attr("transform", `translate(0,${height - margin.bottom})`)
        .call(d3.axisBottom(x))
        .attr("color", THEMES[theme].text);

      svg.append("g")
        .attr("transform", `translate(${margin.left},0)`)
        .call(d3.axisLeft(y))
        .attr("color", THEMES[theme].text);

      // Symbols
      svg.append("g")
        .selectAll("path")
        .data(data)
        .join("path")
        .attr("transform", d =>
          `translate(${x(d.sepalLength)},${y(d.sepalWidth)})`
        )
        .attr("d", d => shapeScale(d.species))
        .attr("fill", d => color(d.species))
        .attr("stroke", "#000");

      // Legend
      const legend = svg.append("g")
        .attr("transform", `translate(${width - 120},50)`);

      species.forEach((s, i) => {
        legend.append("rect")
          .attr("x", 0)
          .attr("y", i * 20)
          .attr("width", 12)
          .attr("height", 12)
          .attr("fill", color(s));

        legend.append("text")
          .attr("x", 18)
          .attr("y", i * 20 + 10)
          .attr("fill", THEMES[theme].text)
          .text(s);
      });
    });

  }, [view, theme, palette]);

  /* ======================= 3D SCATTER ======================= */
  useEffect(() => {
    if (view !== "3D") return;

    ref3D.current.innerHTML = "";

    const containerWidth = ref3D.current.parentElement.clientWidth;
    const width = containerWidth - 40;
    const height = 500;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(THEMES[theme].threeBg);

    const camera = new THREE.PerspectiveCamera(45, width / height, 1, 2000);
    camera.position.set(120, 120, 120);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    ref3D.current.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;

    scene.add(new THREE.AmbientLight(0xffffff, 0.8));
    scene.add(new THREE.AxesHelper(100));

    d3.csv("/iris.csv", d => ({
      sepalLength: +d.sepalLength,
      sepalWidth: +d.sepalWidth,
      petalLength: +d.petalLength,
      species: d.species
    })).then(data => {

      const valid = data.filter(d =>
        !isNaN(d.sepalLength) &&
        !isNaN(d.sepalWidth) &&
        !isNaN(d.petalLength)
      );

      if (!valid.length) return;

      const species = Array.from(new Set(valid.map(d => d.species)));
      const color = d3.scaleOrdinal()
        .domain(species)
        .range(PALETTES[palette]);

      const xScale = d3.scaleLinear()
        .domain(d3.extent(valid, d => d.sepalLength))
        .range([-50, 50]);

      const yScale = d3.scaleLinear()
        .domain(d3.extent(valid, d => d.sepalWidth))
        .range([-50, 50]);

      const zScale = d3.scaleLinear()
        .domain(d3.extent(valid, d => d.petalLength))
        .range([-50, 50]);

      valid.forEach(d => {
        const geometry = new THREE.SphereGeometry(3, 16, 16);
        const material = new THREE.MeshStandardMaterial({
          color: new THREE.Color(color(d.species))
        });

        const sphere = new THREE.Mesh(geometry, material);

        sphere.position.x = xScale(d.sepalLength);
        sphere.position.y = yScale(d.sepalWidth);
        sphere.position.z = zScale(d.petalLength);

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
        Scatterplot Shapes – {view}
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