import React, { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import * as THREE from "three";

const THEMES = {
  Light: { bg: "#ffffff", text: "#111", threeBg: 0xffffff },
  Dark: { bg: "#020617", text: "#ffffff", threeBg: 0x020617 }
};

/* ✅ Color Options Added */
const COLOR_OPTIONS = {
  OrangeRed: { start: "#ff7f0e", end: "#d62728" },
  BluePurple: { start: "#2563eb", end: "#7c3aed" },
  GreenTeal: { start: "#22c55e", end: "#14b8a6" },
  PinkSlate: { start: "#ec4899", end: "#475569" }
};

const InequalityChart = () => {
  const svgRef = useRef(null);
  const threeRef = useRef(null);

  const [view, setView] = useState("2D");
  const [theme, setTheme] = useState("Light");
  const [colorScheme, setColorScheme] = useState("OrangeRed"); // ✅ new state

  /* ===================== 2D ===================== */
  useEffect(() => {
    if (view !== "2D") return;

    const width = 928;
    const height = 640;
    const marginTop = 40;
    const marginRight = 20;
    const marginBottom = 40;
    const marginLeft = 60;

    const { start: startColor, end: endColor } =
      COLOR_OPTIONS[colorScheme];

    d3.csv("/metros.csv", d3.autoType).then((data) => {
      const svg = d3.select(svgRef.current);
      svg.selectAll("*").remove();

      const padLinear = ([x0, x1], k) => {
        const dx = (x1 - x0) * k / 2;
        return [x0 - dx, x1 + dx];
      };

      const padLog = (x, k) =>
        padLinear(x.map(Math.log), k).map(Math.exp);

      const x = d3.scaleLog()
        .domain(
          padLog(
            d3.extent(data.flatMap(d => [d.POP_1980, d.POP_2015])),
            0.1
          )
        )
        .range([marginLeft, width - marginRight]);

      const y = d3.scaleLinear()
        .domain(
          padLinear(
            d3.extent(data.flatMap(d => [d.R90_10_1980, d.R90_10_2015])),
            0.1
          )
        )
        .range([height - marginBottom, marginTop]);

      svg
        .attr("viewBox", [0, 0, width, height])
        .style("background", THEMES[theme].bg);

      /* GRID */
      svg.append("g")
        .attr("stroke", "#999")
        .attr("stroke-opacity", 0.1)
        .selectAll("line")
        .data(x.ticks())
        .join("line")
        .attr("x1", d => x(d))
        .attr("x2", d => x(d))
        .attr("y1", marginTop)
        .attr("y2", height - marginBottom);

      svg.append("g")
        .attr("stroke", "#999")
        .attr("stroke-opacity", 0.1)
        .selectAll("line")
        .data(y.ticks())
        .join("line")
        .attr("y1", d => y(d))
        .attr("y2", d => y(d))
        .attr("x1", marginLeft)
        .attr("x2", width - marginRight);

      /* AXES */
      svg.append("g")
        .attr("transform", `translate(0,${height - marginBottom})`)
        .call(d3.axisBottom(x).ticks(width / 80, ".1s"))
        .attr("color", THEMES[theme].text);

      svg.append("g")
        .attr("transform", `translate(${marginLeft},0)`)
        .call(d3.axisLeft(y))
        .attr("color", THEMES[theme].text);

      /* ARCS */
      const arc = (x1, y1, x2, y2) => {
        const r = Math.hypot(x2 - x1, y2 - y1) * 1.2;
        return `M ${x1},${y1} A ${r},${r} 0 0,1 ${x2},${y2}`;
      };

      svg.append("g")
        .attr("fill", "none")
        .selectAll("path")
        .data(data)
        .join("path")
        .attr("d", d =>
          arc(
            x(d.POP_1980),
            y(d.R90_10_1980),
            x(d.POP_2015),
            y(d.R90_10_2015)
          )
        )
        .attr("stroke", endColor)
        .attr("stroke-width", 2)
        .attr("opacity", 0.85);

      /* START POINTS */
      svg.append("g")
        .selectAll("circle")
        .data(data)
        .join("circle")
        .attr("cx", d => x(d.POP_1980))
        .attr("cy", d => y(d.R90_10_1980))
        .attr("r", 3)
        .attr("fill", startColor);
    });

  }, [view, theme, colorScheme]);



  /* ===================== TRUE 3D ===================== */
  useEffect(() => {
    if (view !== "3D") return;

    threeRef.current.innerHTML = "";

    const width = 928;
    const height = 640;

    const { end } = COLOR_OPTIONS[colorScheme];

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(THEMES[theme].threeBg);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 2000);
    camera.position.set(0, 20, 60);
    camera.lookAt(0, 5, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    threeRef.current.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    scene.add(new THREE.DirectionalLight(0xffffff, 1));

    const axes = new THREE.AxesHelper(30);
    axes.position.set(0, 5, 0);
    scene.add(axes);

    d3.csv("/metros.csv", d3.autoType).then(data => {

      const xScale = d3.scaleLinear()
        .domain(d3.extent(data.flatMap(d => [d.POP_1980, d.POP_2015])))
        .range([-25, 25]);

      const yScale = d3.scaleLinear()
        .domain(d3.extent(data.flatMap(d => [d.R90_10_1980, d.R90_10_2015])))
        .range([0, 15]);

      const zScale = d3.scaleLinear()
        .domain(d3.extent(data, d => d.POP_2015 - d.POP_1980))
        .range([-10, 10]);

      data.forEach(d => {
        const geometry = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(
            xScale(d.POP_1980),
            yScale(d.R90_10_1980),
            0
          ),
          new THREE.Vector3(
            xScale(d.POP_2015),
            yScale(d.R90_10_2015),
            zScale(d.POP_2015 - d.POP_1980)
          )
        ]);

        const material = new THREE.LineBasicMaterial({
          color: new THREE.Color(end)
        });

        scene.add(new THREE.Line(geometry, material));
      });
    });

    const animate = () => {
      requestAnimationFrame(animate);
      scene.rotation.y += 0.003;
      renderer.render(scene, camera);
    };
    animate();

    return () => renderer.dispose();
  }, [view, theme, colorScheme]);



  return (
    <div className="bg-white p-6 rounded shadow">

      <h2
        style={{
          fontWeight: 700,
          fontSize: "18px",
          marginBottom: "14px",
          textAlign: "center"
        }}
      >
        Inequality Change: Population vs Income Gap (1980 → 2015)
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
            value={colorScheme}
            onChange={e => setColorScheme(e.target.value)}
          >
            {Object.keys(COLOR_OPTIONS).map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>

      {view === "2D" && <svg ref={svgRef} />}
      {view === "3D" && <div ref={threeRef} />}
    </div>
  );
};

export default InequalityChart;