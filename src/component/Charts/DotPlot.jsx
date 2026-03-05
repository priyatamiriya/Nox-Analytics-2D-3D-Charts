import React, { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls";

const THEMES = {
  Light: { bg: "#ffffff", text: "#111", threeBg: 0xffffff },
  Dark: { bg: "#020617", text: "#ffffff", threeBg: 0x020617 }
};

const PALETTES = {
  Spectral: d3.schemeSpectral[9],
  Category10: d3.schemeCategory10,
  Accent: d3.schemeAccent
};

export default function DotPlot() {
  const ref2D = useRef();
  const ref3D = useRef();

  const [order, setOrder] = useState("<10");
  const [view, setView] = useState("2D");
  const [theme, setTheme] = useState("Light");
  const [palette, setPalette] = useState("Spectral");

  /* ======================= 2D DOTPLOT ======================= */
  useEffect(() => {
    if (view !== "2D") return;

    const containerWidth = ref2D.current.parentElement.clientWidth;
    const width = containerWidth - 40;

    d3.select(ref2D.current).selectAll("*").remove();

    d3.csv("/us-population-state-age.csv", d3.autoType).then(raw => {

      const ages = raw.columns.slice(1);

      const total = new Map(
        raw.map(d => [d.name, d3.sum(ages, a => d[a])])
      );

      const data = ages.flatMap(age =>
        raw.map(d => ({
          state: d.name,
          age,
          share: d[age] / total.get(d.name)
        }))
      );

      const states = d3.group(data, d => d.state);

      const height = states.size * 18;
      const margin = { top: 40, right: 20, bottom: 20, left: 70 };

      const x = d3.scaleLinear()
        .domain([0, d3.max(data, d => d.share)])
        .range([margin.left, width - margin.right]);

      const y = d3.scalePoint()
        .domain([...states.keys()])
        .range([margin.top, height - margin.bottom])
        .padding(1);

      const color = d3.scaleOrdinal()
        .domain(ages)
        .range(PALETTES[palette]);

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
        .text("US Population Dot Plot (2D)");

      const g = svg.append("g")
        .selectAll("g")
        .data(states)
        .join("g")
        .attr("transform", ([state]) => `translate(0,${y(state)})`);

      g.append("line")
        .attr("stroke", "#aaa")
        .attr("x1", ([, v]) => x(d3.min(v, d => d.share)))
        .attr("x2", ([, v]) => x(d3.max(v, d => d.share)));

      g.append("g")
        .selectAll("circle")
        .data(([, v]) => v)
        .join("circle")
        .attr("cx", d => x(d.share))
        .attr("r", 4)
        .attr("fill", d => color(d.age));

      g.append("text")
        .attr("x", ([, v]) => x(d3.min(v, d => d.share)) - 6)
        .attr("dy", "0.35em")
        .attr("text-anchor", "end")
        .attr("fill", THEMES[theme].text)
        .text(([state]) => state);

      function update(orderAge) {
        const list = data.filter(d => d.age === orderAge);
        const sorted = [...list]
          .sort((a, b) => d3.descending(a.share, b.share))
          .map(d => d.state);

        y.domain(sorted);

        g.transition()
          .duration(600)
          .attr("transform", ([state]) => `translate(0,${y(state)})`);
      }

      update(order);
    });

  }, [view, order, theme, palette]);

  /* ======================= 3D DOTPLOT ======================= */
  useEffect(() => {
    if (view !== "3D") return;

    ref3D.current.innerHTML = "";

    const containerWidth = ref3D.current.parentElement.clientWidth;
    const width = containerWidth - 40;
    const height = 500;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(THEMES[theme].threeBg);

    const camera = new THREE.PerspectiveCamera(45, width / height, 1, 2000);
    camera.position.set(200, 150, 200);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    ref3D.current.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;

    scene.add(new THREE.AmbientLight(0xffffff, 0.8));
    scene.add(new THREE.AxesHelper(150));

    d3.csv("/us-population-state-age.csv", d3.autoType).then(raw => {

      const ages = raw.columns.slice(1);

      const total = new Map(
        raw.map(d => [d.name, d3.sum(ages, a => d[a])])
      );

      const data = ages.flatMap(age =>
        raw.map(d => ({
          state: d.name,
          age,
          share: d[age] / total.get(d.name)
        }))
      );

      const color = d3.scaleOrdinal()
        .domain(ages)
        .range(PALETTES[palette]);

      const xScale = d3.scaleLinear()
        .domain(d3.extent(data, d => d.share))
        .range([-80, 80]);

      const yScale = d3.scalePoint()
        .domain([...new Set(data.map(d => d.state))])
        .range([-80, 80]);

      const zScale = d3.scaleOrdinal()
        .domain(ages)
        .range(d3.range(-50, 50, 100 / ages.length));

      data.forEach(d => {
        const geometry = new THREE.SphereGeometry(3, 16, 16);
        const material = new THREE.MeshStandardMaterial({
          color: new THREE.Color(color(d.age))
        });

        const sphere = new THREE.Mesh(geometry, material);

        sphere.position.x = xScale(d.share);
        sphere.position.y = yScale(d.state);
        sphere.position.z = zScale(d.age);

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
        Dot Plot – {view}
      </h2>

      <div style={{ display: "flex", gap: 20, marginBottom: 12 }}>
        <select value={view} onChange={e => setView(e.target.value)}>
          <option value="2D">2D</option>
          <option value="3D">3D</option>
        </select>

        <select value={order} onChange={e => setOrder(e.target.value)}>
          <option>&lt;10</option>
          <option>10-19</option>
          <option>20-29</option>
          <option>30-39</option>
          <option>40-49</option>
          <option>50-59</option>
          <option>60-69</option>
          <option>70-79</option>
          <option>≥80</option>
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