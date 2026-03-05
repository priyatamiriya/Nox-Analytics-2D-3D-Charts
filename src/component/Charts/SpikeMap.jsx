import React, { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import * as THREE from "three";
import * as topojson from "topojson-client";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls";

const THEMES = {
  Light: { bg: "#ffffff", text: "#111", threeBg: 0xf1f5f9 },
  Dark: { bg: "#020617", text: "#ffffff", threeBg: 0x0f172a }
};

const COLORS = {
  Red: "#dc2626",
  Blue: "#2563eb",
  Green: "#16a34a"
};

export default function SpikeMap() {
  const ref2D = useRef();
  const ref3D = useRef();

  const [view, setView] = useState("2D");
  const [theme, setTheme] = useState("Light");
  const [color, setColor] = useState("Red");

  /* ======================= 2D SPIKE MAP ======================= */
  useEffect(() => {
    if (view !== "2D") return;

    const containerWidth = ref2D.current.parentElement.clientWidth;
    const width = containerWidth - 40;
    const height = 600;

    d3.select(ref2D.current).selectAll("*").remove();

    const svg = d3.select(ref2D.current)
      .append("svg")
      .attr("width", width)
      .attr("height", height)
      .style("background", THEMES[theme].bg);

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

      const counties = new Map(
        topojson.feature(us, us.objects.counties)
          .features.map(d => [d.id, d])
      );

      const states = new Map(
        topojson.feature(us, us.objects.states)
          .features.map(d => [d.id, d])
      );

      const data = population
        .map(d => ({
          ...d,
          county: counties.get(d.fips),
          state: states.get(d.fips.slice(0, 2))
        }))
        .filter(d => d.county);

      const spikeScale = d3.scaleLinear()
        .domain([0, d3.max(data, d => d.population)])
        .range([0, 200]);

      const path = d3.geoPath();

      const spike = (h, w = 6) =>
        `M${-w / 2},0L0,${-h}L${w / 2},0`;

      svg.append("path")
        .datum(topojson.feature(us, us.objects.nation))
        .attr("fill", "#eee")
        .attr("d", path);

      svg.append("path")
        .datum(
          topojson.mesh(us, us.objects.states, (a, b) => a !== b)
        )
        .attr("fill", "none")
        .attr("stroke", "#fff")
        .attr("stroke-width", 1)
        .attr("d", path);

      const format = d3.format(",");

      svg.append("g")
        .attr("fill", COLORS[color])
        .attr("fill-opacity", 0.6)
        .attr("stroke", COLORS[color])
        .attr("stroke-width", 0.6)
        .selectAll("path")
        .data(data)
        .join("path")
        .attr("transform", d => {
          const [x, y] = path.centroid(d.county);
          return isNaN(x) ? null : `translate(${x},${y})`;
        })
        .attr("d", d => spike(spikeScale(d.population)))
        .append("title")
        .text(d =>
          `${d.county.properties.name}, ${d.state?.properties?.name || ""}
Population: ${format(d.population)}`
        );
    });

  }, [view, theme, color]);

  /* ======================= 3D SPIKE MAP ======================= */
  useEffect(() => {
    if (view !== "3D") return;

    ref3D.current.innerHTML = "";

    const containerWidth = ref3D.current.parentElement.clientWidth;
    const width = containerWidth - 40;
    const height = 600;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(THEMES[theme].threeBg);

    const camera = new THREE.PerspectiveCamera(45, width / height, 1, 5000);
    camera.position.set(0, 350, 450);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    ref3D.current.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;

    scene.add(new THREE.AmbientLight(0xffffff, 0.9));
    scene.add(new THREE.AxesHelper(250));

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

      const counties = new Map(
        topojson.feature(us, us.objects.counties)
          .features.map(d => [d.id, d])
      );

      const data = population
        .map(d => ({
          ...d,
          county: counties.get(d.fips)
        }))
        .filter(d => d.county);

      const spikeScale = d3.scaleLinear()
        .domain([0, d3.max(data, d => d.population)])
        .range([0, 250]);

      const path = d3.geoPath();

      data.forEach(d => {
        const [x, y] = path.centroid(d.county);
        if (isNaN(x)) return;

        const heightValue = spikeScale(d.population);

        const geometry = new THREE.ConeGeometry(5, heightValue, 8);
        const material = new THREE.MeshStandardMaterial({
          color: COLORS[color],
          transparent: true,
          opacity: 0.8
        });

        const spike = new THREE.Mesh(geometry, material);

        spike.position.x = x - width / 2;
        spike.position.z = y - height / 2;
        spike.position.y = heightValue / 2;

        scene.add(spike);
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
        Spike Map – {view}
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