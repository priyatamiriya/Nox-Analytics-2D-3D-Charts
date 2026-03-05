import React, { useState, useEffect, useRef } from "react";
import * as d3 from "d3";
import * as THREE from "three";

/* ======================= COLOR THEMES ======================= */
const COLOR_THEMES = {
  Tableau: d3.schemeTableau10,
  Category10: d3.schemeCategory10,
  Accent: d3.schemeAccent,
  Dark2: d3.schemeDark2
};

/* ======================= 2D COMPONENT ======================= */
function Streamgraph2D({ palette }) {   
  const ref = useRef(null);

  useEffect(() => {
    const container = ref.current;
    d3.select(container).selectAll("*").remove();

    d3.csv("/unemployment.csv", d => ({
      date: new Date(d.date),
      industry: d.industry,
      unemployed: +d.unemployed
    })).then(raw => {

      const data = raw.filter(d =>
        d.date instanceof Date && !isNaN(d.unemployed)
      );

      const width = 928;
      const height = 500;
      const margin = { top: 20, right: 20, bottom: 30, left: 60 };

      const industries = Array.from(d3.union(data.map(d => d.industry)));

      const series = d3.stack()
        .keys(industries)
        .value(([, D], key) => D.get(key)?.unemployed || 0)
        .offset(d3.stackOffsetWiggle)
        .order(d3.stackOrderInsideOut)
        (d3.index(data, d => d.date, d => d.industry));

      const x = d3.scaleUtc()
        .domain(d3.extent(data, d => d.date))
        .range([margin.left, width - margin.right]);

      const y = d3.scaleLinear()
        .domain(d3.extent(series.flat(2)))
        .nice()
        .range([height - margin.bottom, margin.top]);

      const color = d3.scaleOrdinal()
        .domain(industries)
        .range(COLOR_THEMES[palette]);

      const area = d3.area()
        .curve(d3.curveBasis)
        .x(d => x(d.data[0]))
        .y0(d => y(d[0]))
        .y1(d => y(d[1]));

      const svg = d3.select(container)
        .append("svg")
        .attr("width", width)
        .attr("height", height);

      svg.append("g")
        .selectAll("path")
        .data(series)
        .join("path")
        .attr("fill", d => color(d.key))
        .attr("d", area);
    });

  }, [palette]);

  return <div ref={ref} />;
}


/* ======================= 3D COMPONENT ======================= */
function Streamgraph3D({ palette }) {
  const ref = useRef(null);

  useEffect(() => {
    const container = ref.current;
    container.innerHTML = "";

    const width = 928;
    const height = 500;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xffffff);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 2000);
    camera.position.set(0, 60, 120);
    camera.lookAt(0, 20, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.7));

    d3.csv("/unemployment.csv", d => ({
      date: new Date(d.date),
      industry: d.industry,
      unemployed: +d.unemployed
    })).then(raw => {

      const data = raw.filter(d =>
        d.date instanceof Date && !isNaN(d.unemployed)
      );

      const industries = Array.from(d3.union(data.map(d => d.industry)));

      const series = d3.stack()
        .keys(industries)
        .value(([, D], key) => D.get(key)?.unemployed || 0)
        .offset(d3.stackOffsetWiggle)
        .order(d3.stackOrderInsideOut)
        (d3.index(data, d => d.date, d => d.industry));

      const xScale = d3.scaleLinear()
        .domain([0, series[0].length])
        .range([-40, 40]);

      const yScale = d3.scaleLinear()
        .domain(d3.extent(series.flat(2)))
        .range([0, 40]);

      const color = d3.scaleOrdinal()
        .domain(industries)
        .range(COLOR_THEMES[palette]);

      series.forEach((layer, i) => {
        const shape = new THREE.Shape();

        layer.forEach((d, idx) => {
          const x = xScale(idx);
          const y = yScale(d[1]);
          if (idx === 0) shape.moveTo(x, y);
          shape.lineTo(x, y);
        });

        for (let j = layer.length - 1; j >= 0; j--) {
          shape.lineTo(xScale(j), yScale(layer[j][0]));
        }

        const geometry = new THREE.ExtrudeGeometry(shape, {
          depth: 4,
          bevelEnabled: false
        });

        const material = new THREE.MeshStandardMaterial({
          color: color(layer.key)
        });

        const mesh = new THREE.Mesh(geometry, material);
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.z = -i * 6;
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

  }, [palette]);

  return <div ref={ref} />;
}


/* ======================= MAIN COMPONENT ======================= */
export default function Streamgraph() {
  const [view, setView] = useState("2D");
  const [palette, setPalette] = useState("Tableau");

  return (
    <div className="bg-white p-6 rounded shadow">

      <h2 style={{ textAlign: "center", fontWeight: 700, marginBottom: 16 }}>
        Unemployment by Industry – Streamgraph
      </h2>

      <div style={{ display: "flex", gap: 20, marginBottom: 12 }}>
        <select value={view} onChange={e => setView(e.target.value)}>
          <option value="2D">2D</option>
          <option value="3D">3D</option>
        </select>

        <select value={palette} onChange={e => setPalette(e.target.value)}>
          {Object.keys(COLOR_THEMES).map(p => (
            <option key={p}>{p}</option>
          ))}
        </select>
      </div>

      {view === "2D"
        ? <Streamgraph2D key="2d" palette={palette} />   
        : <Streamgraph3D key="3d" palette={palette} />}
    </div>
  );  
}