import React, { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import * as THREE from "three";

const THEMES = {
  Light: { bg: "#ffffff", text: "#111", threeBg: 0xffffff },
  Dark: { bg: "#020617", text: "#ffffff", threeBg: 0x020617 }
};

const COLOR_SCHEMES = {
  Spectral: t => d3.interpolateSpectral(1 - t),
  Viridis: d3.interpolateViridis,
  Plasma: d3.interpolatePlasma,
  Turbo: d3.interpolateTurbo
};

export default function SeaIceExtent() {
  const svgRef = useRef();
  const threeRef = useRef();

  const [replay, setReplay] = useState(0);
  const [view, setView] = useState("2D");
  const [theme, setTheme] = useState("Light");
  const [colorScheme, setColorScheme] = useState("Spectral");

  /* ======================= 2D (ORIGINAL LOGIC PRESERVED) ======================= */
  useEffect(() => {
    if (view !== "2D") return;

    d3.csv("/sea-ice-extent.csv", d => ({
      date: new Date(d.date),
      value: +d.extent
    })).then(raw => {

      const data = raw.filter(d => !isNaN(d.date) && d.value > 0);

      const width = 928;
      const height = 720;
      const margin = { top: 20, right: 30, bottom: 30, left: 50 };

      d3.select(svgRef.current).selectAll("*").remove();

      const intrayear = (date) => {
        const d = new Date(+date);
        d.setUTCFullYear(2000);
        return d;
      };

      const x = d3.scaleUtc()
        .domain([Date.UTC(2000, 0, 1), Date.UTC(2001, 0, 0)])
        .range([margin.left, width - margin.right]);

      const y = d3.scaleLinear()
        .domain([0, d3.max(data, d => d.value)])
        .nice()
        .range([height - margin.bottom, margin.top]);

      const color = d3.scaleSequential()
        .domain(d3.extent(data, d => d.date.getUTCFullYear()))
        .interpolator(COLOR_SCHEMES[colorScheme]);

      const line = d3.line()
        .defined(d => !isNaN(d.value))
        .x(d => x(intrayear(d.date)))
        .y(d => y(d.value));

      const svg = d3.select(svgRef.current)
        .append("svg")
        .attr("width", width)
        .attr("height", height)
        .style("background", THEMES[theme].bg);

      svg.append("g")
        .attr("transform", `translate(0,${height - margin.bottom})`)
        .call(d3.axisBottom(x).ticks(width / 80, "%B"))
        .call(g => g.select(".domain").remove())
        .attr("color", THEMES[theme].text);

      svg.append("g")
        .attr("transform", `translate(${margin.left},0)`)
        .call(d3.axisLeft(y).ticks(null, "s"))
        .call(g => g.select(".domain").remove())
        .attr("color", THEMES[theme].text);

      const g = svg.append("g")
        .attr("fill", "none")
        .attr("stroke-width", 1.4);

      (async function animate() {
        for (const [year, values] of d3.group(data, d => d.date.getUTCFullYear())) {

          const path = g.append("path")
            .datum(values)
            .attr("stroke", color(year))
            .attr("d", line)
            .attr("stroke-dasharray", "0,1");

          const length = path.node().getTotalLength();

          await path.transition()
            .duration(700)
            .ease(d3.easeLinear)
            .attr("stroke-dasharray", `${length},${length}`)
            .end();

          const last = values[values.length - 1];
          if (!isNaN(last.value)) {
            g.append("text")
              .attr("x", x(intrayear(last.date)) + 4)
              .attr("y", y(last.value))
              .attr("fill", color(year))
              .attr("font-size", 10)
              .attr("paint-order", "stroke")
              .attr("stroke", "white")
              .attr("stroke-width", 3)
              .text(year);
          }
        }
      })();
    });
  }, [replay, view, theme, colorScheme]);



  /* ======================= TRUE 3D VERSION ======================= */
  useEffect(() => {
    if (view !== "3D") return;

    threeRef.current.innerHTML = "";

    const width = 928;
    const height = 720;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(THEMES[theme].threeBg);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 3000);
    camera.position.set(0, 40, 100);
    camera.lookAt(0, 10, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    threeRef.current.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    scene.add(new THREE.DirectionalLight(0xffffff, 1));

    const axes = new THREE.AxesHelper(40);
    axes.position.set(0, 10, 0);
    scene.add(axes);

    d3.csv("/sea-ice-extent.csv", d => ({
      date: new Date(d.date),
      value: +d.extent
    })).then(data => {

      data = data.filter(d => !isNaN(d.date) && d.value > 0);

      const years = [...new Set(data.map(d => d.date.getUTCFullYear()))];

      const xScale = d3.scaleLinear()
        .domain([0, 12])
        .range([-30, 30]);

      const yScale = d3.scaleLinear()
        .domain([0, d3.max(data, d => d.value)])
        .range([0, 25]);

      const zScale = d3.scaleLinear()
        .domain(d3.extent(years))
        .range([-20, 20]);

      const color = d3.scaleSequential()
        .domain(d3.extent(years))
        .interpolator(COLOR_SCHEMES[colorScheme]);

      years.forEach(year => {
        const values = data.filter(d => d.date.getUTCFullYear() === year);

        for (let i = 0; i < values.length - 1; i++) {
          const p1 = values[i];
          const p2 = values[i + 1];

          const geometry = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(
              xScale(p1.date.getUTCMonth()),
              yScale(p1.value),
              zScale(year)
            ),
            new THREE.Vector3(
              xScale(p2.date.getUTCMonth()),
              yScale(p2.value),
              zScale(year)
            )
          ]);

          const material = new THREE.LineBasicMaterial({
            color: new THREE.Color(color(year))
          });

          scene.add(new THREE.Line(geometry, material));
        }
      });
    });

    const animate = () => {
      requestAnimationFrame(animate);
      scene.rotation.y += 0.002;
      renderer.render(scene, camera);
    };
    animate();

    return () => renderer.dispose();
  }, [view, theme, colorScheme]);



  return (
    <div className="bg-white p-6 rounded shadow">

      {/* ===== TITLE ===== */}
      <h2 style={{
        textAlign: "center",
        fontWeight: 700,
        marginBottom: 14
      }}>
        Arctic Sea Ice Extent (1978–2017)
      </h2>

      {/* ===== CONTROLS ===== */}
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
          <label style={{ fontWeight: 600 }}>Colors: </label>
          <select value={colorScheme} onChange={e => setColorScheme(e.target.value)}>
            {Object.keys(COLOR_SCHEMES).map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        {view === "2D" && (
          <button
            onClick={() => setReplay(v => v + 1)}
            style={{
              background: "#fff",
              border: "1px solid #ddd",
              padding: "6px 12px",
              borderRadius: 6,
              cursor: "pointer"
            }}
          >
            Replay
          </button>
        )}
      </div>

      {view === "2D" && <div ref={svgRef}></div>}
      {view === "3D" && <div ref={threeRef}></div>}
    </div>
  );
}