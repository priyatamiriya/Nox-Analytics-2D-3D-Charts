import React, { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls";

const THEMES = {
  Light: { bg: "#ffffff", text: "#111", threeBg: 0xffffff },
  Dark: { bg: "#020617", text: "#ffffff", threeBg: 0x020617 }
};

const COLORS = {
  Blue: "#3b82f6",
  Green: "#10b981",
  Red: "#ef4444",
  Purple: "#8b5cf6"
};

export default function Scatterplot() {
  const ref2D = useRef();
  const ref3D = useRef();

  const [view, setView] = useState("2D");
  const [theme, setTheme] = useState("Light");
  const [color, setColor] = useState("Blue");

  /* ======================= 2D SCATTER ======================= */
  useEffect(() => {
    if (view !== "2D") return;

    const containerWidth = ref2D.current.parentElement.clientWidth;
    const width = containerWidth - 40;
    const height = 500;

    const margin = { top: 50, right: 30, bottom: 50, left: 60 };

    d3.select(ref2D.current).selectAll("*").remove();

    d3.csv("/mtcars.csv", d => ({
      name: d.name,
      mpg: +d.mpg,
      hp: +d.hp
    })).then(raw => {

      const cars = raw.filter(
        d =>
          d.name &&
          !isNaN(d.mpg) &&
          !isNaN(d.hp)
      );

      if (!cars.length) return;

      const x = d3.scaleLinear()
        .domain(d3.extent(cars, d => d.mpg))
        .nice()
        .range([margin.left, width - margin.right]);

      const y = d3.scaleLinear()
        .domain(d3.extent(cars, d => d.hp))
        .nice()
        .range([height - margin.bottom, margin.top]);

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
        .text("MPG vs Horsepower (2D)");

      // Axes
      svg.append("g")
        .attr("transform", `translate(0,${height - margin.bottom})`)
        .call(d3.axisBottom(x))
        .attr("color", THEMES[theme].text);

      svg.append("g")
        .attr("transform", `translate(${margin.left},0)`)
        .call(d3.axisLeft(y))
        .attr("color", THEMES[theme].text);

      // Points
      svg.append("g")
        .selectAll("circle")
        .data(cars)
        .join("circle")
        .attr("cx", d => x(d.mpg))
        .attr("cy", d => y(d.hp))
        .attr("r", 5)
        .attr("fill", COLORS[color]);

    });

  }, [view, theme, color]);

  /* ======================= 3D SCATTER (WITH Z AXIS) ======================= */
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

    const axesHelper = new THREE.AxesHelper(100);
    scene.add(axesHelper);

    d3.csv("/mtcars.csv", d => ({
      mpg: +d.mpg,
      hp: +d.hp,
      wt: +d.wt
    })).then(data => {

      const valid = data.filter(d =>
        !isNaN(d.mpg) &&
        !isNaN(d.hp) &&
        !isNaN(d.wt)
      );

      if (!valid.length) return;

      const xScale = d3.scaleLinear()
        .domain(d3.extent(valid, d => d.mpg))
        .range([-50, 50]);

      const yScale = d3.scaleLinear()
        .domain(d3.extent(valid, d => d.hp))
        .range([-50, 50]);

      const zScale = d3.scaleLinear()
        .domain(d3.extent(valid, d => d.wt))
        .range([-50, 50]);

      valid.forEach(d => {
        const geometry = new THREE.SphereGeometry(3, 16, 16);
        const material = new THREE.MeshStandardMaterial({
          color: COLORS[color]
        });

        const sphere = new THREE.Mesh(geometry, material);

        sphere.position.x = xScale(d.mpg);
        sphere.position.y = yScale(d.hp);
        sphere.position.z = zScale(d.wt);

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

  }, [view, theme, color]);

  return (
    <div className="bg-white p-6 rounded shadow overflow-hidden">

      <h2 style={{
        textAlign: "center",
        fontWeight: 700,
        marginBottom: 16,
        color: THEMES[theme].text
      }}>
        Scatterplot – {view}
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

      {view === "2D" && <div ref={ref2D} />}
      {view === "3D" && <div ref={ref3D} />}

    </div>
  );
}