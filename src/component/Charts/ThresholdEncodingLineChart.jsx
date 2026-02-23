import { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import * as THREE from "three";

const THEMES = {
  Light: { bg: "#ffffff", text: "#111", threeBg: 0xffffff },
  Dark: { bg: "#020617", text: "#ffffff", threeBg: 0x020617 }
};

/* ✅ Threshold Color Sets */
const THRESHOLD_COLORS = {
  RedBlack: { above: "red", below: "black" },
  BlueGray: { above: "#2563eb", below: "#64748b" },
  OrangeSlate: { above: "#f97316", below: "#475569" },
  GreenPurple: { above: "#22c55e", below: "#7c3aed" }
};

export default function ThresholdEncodingLineChart() {
  const svgRef = useRef(null);
  const threeRef = useRef(null);

  const [view, setView] = useState("2D");
  const [theme, setTheme] = useState("Light");
  const [thresholdColor, setThresholdColor] = useState("RedBlack"); // ✅ new

  /* ===================== 2D (D3) ===================== */
  useEffect(() => {
    if (view !== "2D") return;

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const width = 928;
    const height = 500;
    const marginTop = 40;
    const marginRight = 30;
    const marginBottom = 40;
    const marginLeft = 50;

    d3.csv("/temperature.csv", d => ({
      date: new Date(d.date),
      temperature: +d.temperature
    })).then(raw => {
      const data = raw.filter(
        d => d.date instanceof Date && !isNaN(d.temperature)
      );
      if (!data.length) return;

      const x = d3.scaleUtc()
        .domain(d3.extent(data, d => d.date))
        .range([marginLeft, width - marginRight]);

      const y = d3.scaleLinear()
        .domain(d3.extent(data, d => d.temperature))
        .nice()
        .range([height - marginBottom, marginTop]);

      const threshold = d3.median(data, d => d.temperature);

      const line = d3.line()
        .curve(d3.curveStep)
        .x(d => x(d.date))
        .y(d => y(d.temperature));

      svg
        .attr("viewBox", `0 0 ${width} ${height}`)
        .style("background", THEMES[theme].bg);

      svg.append("g")
        .attr("transform", `translate(0,${height - marginBottom})`)
        .call(d3.axisBottom(x))
        .attr("color", THEMES[theme].text);

      svg.append("g")
        .attr("transform", `translate(${marginLeft},0)`)
        .call(d3.axisLeft(y))
        .attr("color", THEMES[theme].text);

      /* ✅ Threshold Gradient with selectable colors */
      const { above, below } = THRESHOLD_COLORS[thresholdColor];

      const gradientId = "threshold-gradient";
      const gradient = svg.append("defs")
        .append("linearGradient")
        .attr("id", gradientId)
        .attr("gradientUnits", "userSpaceOnUse")
        .attr("x1", 0)
        .attr("y1", marginTop)
        .attr("x2", 0)
        .attr("y2", height - marginBottom);

      const t = y(threshold);
      const offset =
        ((t - marginTop) / (height - marginTop - marginBottom)) * 100;

      gradient.append("stop")
        .attr("offset", `${offset}%`)
        .attr("stop-color", above);

      gradient.append("stop")
        .attr("offset", `${offset}%`)
        .attr("stop-color", below);

      svg.append("path")
        .datum(data)
        .attr("fill", "none")
        .attr("stroke", `url(#${gradientId})`)
        .attr("stroke-width", 2.5)
        .attr("d", line);
    });

  }, [view, theme, thresholdColor]);



  /* ===================== TRUE 3D (Three.js) ===================== */
  useEffect(() => {
    if (view !== "3D") return;

    threeRef.current.innerHTML = "";

    const width = 928;
    const height = 500;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(THEMES[theme].threeBg);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 15, 35);
    camera.lookAt(0, 5, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    threeRef.current.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    const light = new THREE.DirectionalLight(0xffffff, 1);
    light.position.set(10, 20, 10);
    scene.add(light);

    const axes = new THREE.AxesHelper(15);
    axes.position.set(0, 5, 0);
    scene.add(axes);

    d3.csv("/temperature.csv").then(raw => {
      const data = raw.map(d => ({
        date: d.date,
        temperature: +d.temperature
      }));

      const threshold = d3.median(data, d => d.temperature);
      const { above, below } = THRESHOLD_COLORS[thresholdColor];

      const xScale = d3.scalePoint()
        .domain(data.map(d => d.date))
        .range([-15, 15]);

      const zScale = d3.scaleLinear()
        .domain(d3.extent(data, d => d.temperature))
        .range([-8, 8]);

      for (let i = 0; i < data.length - 1; i++) {
        const p1 = data[i];
        const p2 = data[i + 1];

        const color =
          p2.temperature >= threshold ? above : below;

        const geometry = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(xScale(p1.date), 5, zScale(p1.temperature)),
          new THREE.Vector3(xScale(p2.date), 5, zScale(p2.temperature))
        ]);

        const material = new THREE.LineBasicMaterial({
          color: new THREE.Color(color)
        });

        scene.add(new THREE.Line(geometry, material));
      }
    });

    const animate = () => {
      requestAnimationFrame(animate);
      scene.rotation.y += 0.004;
      renderer.render(scene, camera);
    };
    animate();

    return () => renderer.dispose();

  }, [view, theme, thresholdColor]);



  return (
    <div className="bg-white p-6 rounded shadow">
      <h2 style={{ fontWeight: 700, marginBottom: 10 }}>
        Threshold Encoding – Temperature
      </h2>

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

        {/* ✅ NEW COLOR DROPDOWN */}
        <div>
          <label style={{ fontWeight: 600 }}>Colors: </label>
          <select
            value={thresholdColor}
            onChange={e => setThresholdColor(e.target.value)}
          >
            {Object.keys(THRESHOLD_COLORS).map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>

      {view === "2D" && <svg ref={svgRef} />}
      {view === "3D" && <div ref={threeRef} />}
    </div>
  );
}