import React, { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls";

const THEMES = {
  Light: { bg: "#ffffff", text: "#111", threeBg: 0xffffff },
  Dark: { bg: "#020617", text: "#ffffff", threeBg: 0x020617 }
};

const COLOR_THEMES = {
  RdBu: d3.interpolateRdBu,
  Turbo: d3.interpolateTurbo,
  Viridis: d3.interpolateViridis
};

export default function GlobalTemperatureTrends() {
  const ref2D = useRef();
  const ref3D = useRef();

  const [view, setView] = useState("2D");
  const [theme, setTheme] = useState("Light");
  const [colorTheme, setColorTheme] = useState("RdBu");

  /* ======================= 2D VIEW ======================= */
  useEffect(() => {
    if (view !== "2D") return;

    const containerWidth = ref2D.current.parentElement.clientWidth;
    const width = containerWidth - 40;
    const height = 500;
    const margin = { top: 40, right: 40, bottom: 40, left: 60 };

    d3.select(ref2D.current).selectAll("*").remove();

    d3.csv("/temperatures.csv", d3.autoType).then(rows => {

      const data = [];

      rows.forEach(d => {
        for (let m = 0; m < 12; m++) {
          const value = +d[Object.keys(d)[m + 1]];
          if (!isNaN(value)) {
            data.push({
              date: new Date(Date.UTC(d.Year, m, 1)),
              value
            });
          }
        }
      });

      if (!data.length) return;

      const x = d3.scaleUtc()
        .domain(d3.extent(data, d => d.date))
        .range([margin.left, width - margin.right]);

      const y = d3.scaleLinear()
        .domain(d3.extent(data, d => d.value))
        .nice()
        .range([height - margin.bottom, margin.top]);

      const max = d3.max(data, d => Math.abs(d.value));

      const color = d3.scaleSequential(COLOR_THEMES[colorTheme])
        .domain([max, -max]);

      const svg = d3.select(ref2D.current)
        .append("svg")
        .attr("width", width)
        .attr("height", height)
        .style("background", THEMES[theme].bg);

      svg.append("text")
        .attr("x", width / 2)
        .attr("y", 25)
        .attr("text-anchor", "middle")
        .attr("font-weight", "bold")
        .attr("fill", THEMES[theme].text)
        .text("Global Temperature Trends (2D)");

      svg.append("g")
        .attr("transform", `translate(0,${height - margin.bottom})`)
        .call(d3.axisBottom(x).ticks(width / 80))
        .attr("color", THEMES[theme].text);

      svg.append("g")
        .attr("transform", `translate(${margin.left},0)`)
        .call(d3.axisLeft(y))
        .attr("color", THEMES[theme].text);

      svg.append("g")
        .selectAll("circle")
        .data(data)
        .join("circle")
        .attr("cx", d => x(d.date))
        .attr("cy", d => y(d.value))
        .attr("r", 3)
        .attr("fill", d => color(d.value))
        .attr("opacity", 0.8);
    });

  }, [view, theme, colorTheme]);

  /* ======================= 3D VIEW ======================= */
  useEffect(() => {
    if (view !== "3D") return;

    ref3D.current.innerHTML = "";

    const containerWidth = ref3D.current.parentElement.clientWidth;
    const width = containerWidth - 40;
    const height = 500;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(THEMES[theme].threeBg);

    const camera = new THREE.PerspectiveCamera(45, width / height, 1, 5000);
    camera.position.set(200, 150, 200);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    ref3D.current.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;

    scene.add(new THREE.AmbientLight(0xffffff, 0.8));
    scene.add(new THREE.AxesHelper(200));

    d3.csv("/temperatures.csv", d3.autoType).then(rows => {

      const data = [];

      rows.forEach(d => {
        for (let m = 0; m < 12; m++) {
          const value = +d[Object.keys(d)[m + 1]];
          if (!isNaN(value)) {
            data.push({
              date: new Date(Date.UTC(d.Year, m, 1)),
              value
            });
          }
        }
      });

      if (!data.length) return;

      const xScale = d3.scaleLinear()
        .domain(d3.extent(data, d => d.date.getTime()))
        .range([-150, 150]);

      const yScale = d3.scaleLinear()
        .domain(d3.extent(data, d => d.value))
        .range([-80, 80]);

      const zScale = d3.scaleLinear()
        .domain(d3.extent(data, d => d.value))
        .range([-80, 80]);

      const max = d3.max(data, d => Math.abs(d.value));

      const color = d3.scaleSequential(COLOR_THEMES[colorTheme])
        .domain([max, -max]);

      data.forEach(d => {
        const geometry = new THREE.SphereGeometry(2.5, 16, 16);
        const material = new THREE.MeshStandardMaterial({
          color: new THREE.Color(color(d.value))
        });

        const sphere = new THREE.Mesh(geometry, material);

        sphere.position.x = xScale(d.date.getTime());
        sphere.position.y = yScale(d.value);
        sphere.position.z = zScale(d.value);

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

  }, [view, theme, colorTheme]);

  return (
    <div className="bg-white p-6 rounded shadow overflow-hidden">

      <h2 style={{
        textAlign: "center",
        fontWeight: 700,
        marginBottom: 16,
        color: THEMES[theme].text
      }}>
        Global Temperature Trends – {view}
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

        <select value={colorTheme} onChange={e => setColorTheme(e.target.value)}>
          {Object.keys(COLOR_THEMES).map(c => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>

      {view === "2D" && <div ref={ref2D} />}
      {view === "3D" && <div ref={ref3D} />}

    </div>
  );
}