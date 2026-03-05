import React, { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import * as THREE from "three";
import * as topojson from "topojson-client";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls";

const THEMES = {
  Light: { bg: "#ffffff", text: "#111", threeBg: 0xf5f5f5 },
  Dark: { bg: "#020617", text: "#ffffff", threeBg: 0x0f172a }
};

const COLOR_THEMES = {
  Brown: "#8B4513",
  SteelBlue: "#4682B4",
  Crimson: "#DC143C"
};

export default function BubbleMap() {
  const ref2D = useRef();
  const ref3D = useRef();

  const [view, setView] = useState("2D");
  const [theme, setTheme] = useState("Light");
  const [colorTheme, setColorTheme] = useState("Brown");

  /* ======================= 2D MAP ======================= */
  useEffect(() => {
    if (view !== "2D") return;

    const containerWidth = ref2D.current.parentElement.clientWidth;
    const width = containerWidth - 40;
    const height = 600;

    d3.select(ref2D.current).selectAll("*").remove();

    Promise.all([
      d3.json("/counties-albers-10m.json"),
      d3.json("/population.json")
    ]).then(([us, populationRaw]) => {

      const population = populationRaw
        .slice(1)
        .map(([p, state, county]) => ({
          fips: `${state}${county}`,
          population: +p
        }))
        .filter(d => d.population > 0);

      const counties = topojson.feature(us, us.objects.counties);
      const states = topojson.mesh(us, us.objects.states, (a, b) => a !== b);

      const countyMap = new Map(
        counties.features.map(d => [d.id, d])
      );

      const data = population
        .map(d => ({
          ...d,
          county: countyMap.get(d.fips)
        }))
        .filter(d => d.county);

      const radius = d3.scaleSqrt()
        .domain([0, d3.max(data, d => d.population)])
        .range([0, 40]);

      const path = d3.geoPath();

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
        .text("US Population Bubble Map (2D)");

      svg.append("path")
        .datum(topojson.feature(us, us.objects.nation))
        .attr("fill", "#e5e5e5")
        .attr("d", path);

      svg.append("path")
        .datum(states)
        .attr("fill", "none")
        .attr("stroke", "#fff")
        .attr("stroke-linejoin", "round")
        .attr("d", path);

      svg.append("g")
        .attr("fill", COLOR_THEMES[colorTheme])
        .attr("fill-opacity", 0.5)
        .attr("stroke", "#fff")
        .attr("stroke-width", 0.5)
        .selectAll("circle")
        .data(data)
        .join("circle")
        .attr("transform", d => {
          const [x, y] = path.centroid(d.county);
          return isNaN(x) ? null : `translate(${x},${y})`;
        })
        .attr("r", d => radius(d.population));
    });

  }, [view, theme, colorTheme]);

  /* ======================= 3D MAP ======================= */
  useEffect(() => {
    if (view !== "3D") return;

    ref3D.current.innerHTML = "";

    const containerWidth = ref3D.current.parentElement.clientWidth;
    const width = containerWidth - 40;
    const height = 600;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(THEMES[theme].threeBg);

    const camera = new THREE.PerspectiveCamera(45, width / height, 1, 5000);
    camera.position.set(0, 300, 400);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    ref3D.current.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;

    scene.add(new THREE.AmbientLight(0xffffff, 0.8));
    scene.add(new THREE.AxesHelper(200));

    Promise.all([
      d3.json("/counties-albers-10m.json"),
      d3.json("/population.json")
    ]).then(([us, populationRaw]) => {

      const population = populationRaw
        .slice(1)
        .map(([p, state, county]) => ({
          fips: `${state}${county}`,
          population: +p
        }))
        .filter(d => d.population > 0);

      const counties = topojson.feature(us, us.objects.counties);

      const countyMap = new Map(
        counties.features.map(d => [d.id, d])
      );

      const data = population
        .map(d => ({
          ...d,
          county: countyMap.get(d.fips)
        }))
        .filter(d => d.county);

      const radius = d3.scaleSqrt()
        .domain([0, d3.max(data, d => d.population)])
        .range([1, 20]);

      const heightScale = d3.scaleLinear()
        .domain([0, d3.max(data, d => d.population)])
        .range([0, 120]);

      const path = d3.geoPath();

      data.forEach(d => {
        const [x, y] = path.centroid(d.county);
        if (isNaN(x)) return;

        const geometry = new THREE.CylinderGeometry(
          radius(d.population),
          radius(d.population),
          heightScale(d.population),
          16
        );

        const material = new THREE.MeshStandardMaterial({
          color: COLOR_THEMES[colorTheme],
          transparent: true,
          opacity: 0.7
        });

        const bar = new THREE.Mesh(geometry, material);

        bar.position.x = x - width / 2;
        bar.position.z = y - height / 2;
        bar.position.y = heightScale(d.population) / 2;

        scene.add(bar);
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
        Bubble Map – {view}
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