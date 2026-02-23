import React, { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import * as THREE from "three";

/* ===================== UI THEMES ===================== */
const UI_THEMES = {
  Light: { bg: "#ffffff", text: "#111", threeBg: 0xffffff },
  Dark: { bg: "#020617", text: "#ffffff", threeBg: 0x020617 }
};

/* ===================== COLOR PALETTES ===================== */
const COLOR_THEMES = {
  VioletBrown: {
    type: "gradient",
    colors: ["#9568cf", "#3b2108"]
  },
  TealOrange: {
    type: "gradient",
    colors: ["#14b8a6", "#f97316"]
  },
  Viridis: {
    type: "scale",
    scale: d3.interpolateViridis
  },
  SlateMono: {
    type: "solid",
    color: "#475569"
  }
};

export default function ParallelCoordinates() {
  const svgRef = useRef(null);
  const threeRef = useRef(null);

  const [view, setView] = useState("2D");
  const [uiTheme, setUiTheme] = useState("Light");
  const [colorTheme, setColorTheme] = useState("VioletBrown");

  /* ===================== 2D VERSION ===================== */
  useEffect(() => {
    if (view !== "2D") return;

    d3.csv("/cars.csv", d3.autoType).then((data) => {
      const width = 1000;
      const height = 800;
      const margin = { top: 60, right: 40, bottom: 40, left: 40 };

      const svg = d3.select(svgRef.current);
      svg.selectAll("*").remove();

      const keys = data.columns.slice(1);

      const y = d3.scalePoint()
        .domain(keys)
        .range([margin.top, height - margin.bottom]);

      const x = {};
      keys.forEach(k => {
        x[k] = d3.scaleLinear()
          .domain(d3.extent(data, d => d[k]))
          .range([margin.left, width - margin.right]);
      });

      svg
        .attr("width", width)
        .attr("height", height)
        .style("background", UI_THEMES[uiTheme].bg);

      /* ===== TITLE ===== */
      svg.append("text")
        .attr("x", width / 2)
        .attr("y", 30)
        .attr("text-anchor", "middle")
        .attr("font-weight", 700)
        .attr("fill", UI_THEMES[uiTheme].text)
        .text("Parallel Coordinates – Cars Dataset");

      /* ===== COLOR SETUP ===== */
      let stroke;
      const themeConfig = COLOR_THEMES[colorTheme];

      if (themeConfig.type === "gradient") {
        const defs = svg.append("defs");
        const grad = defs.append("linearGradient")
          .attr("id", "pc-gradient")
          .attr("gradientUnits", "userSpaceOnUse")
          .attr("x1", margin.left)
          .attr("x2", width - margin.right);

        grad.append("stop")
          .attr("offset", "0%")
          .attr("stop-color", themeConfig.colors[0]);

        grad.append("stop")
          .attr("offset", "100%")
          .attr("stop-color", themeConfig.colors[1]);

        stroke = "url(#pc-gradient)";
      }

      if (themeConfig.type === "scale") {
        const colorScale = d3.scaleSequential(
          [0, data.length],
          themeConfig.scale
        );
        stroke = (_, i) => colorScale(i);
      }

      if (themeConfig.type === "solid") {
        stroke = themeConfig.color;
      }

      const line = d3.line()
        .x(d => x[d[0]](d[1]))
        .y(d => y(d[0]));

      svg.append("g")
        .selectAll("path")
        .data(data)
        .join("path")
        .attr("d", d => line(keys.map(k => [k, d[k]])))
        .attr("fill", "none")
        .attr("stroke", stroke)
        .attr("stroke-opacity", 0.35);

      svg.append("g")
        .selectAll("g")
        .data(keys)
        .join("g")
        .attr("transform", d => `translate(0,${y(d)})`)
        .each(function (d) {
          d3.select(this).call(d3.axisBottom(x[d]));
        })
        .append("text")
        .attr("x", margin.left)
        .attr("y", -8)
        .attr("fill", UI_THEMES[uiTheme].text)
        .attr("font-weight", 600)
        .text(d => d);
    });

  }, [view, uiTheme, colorTheme]);



  /* ===================== TRUE 3D VERSION ===================== */
  useEffect(() => {
    if (view !== "3D") return;

    threeRef.current.innerHTML = "";

    const width = 1000;
    const height = 600;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(UI_THEMES[uiTheme].threeBg);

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

    d3.csv("/cars.csv", d3.autoType).then(data => {
      const keys = data.columns.slice(1);

      const yScale = d3.scalePoint()
        .domain(keys)
        .range([-15, 15]);

      const xScales = {};
      keys.forEach(k => {
        xScales[k] = d3.scaleLinear()
          .domain(d3.extent(data, d => d[k]))
          .range([-20, 20]);
      });

      const themeConfig = COLOR_THEMES[colorTheme];
      const colorScale =
        themeConfig.type === "scale"
          ? d3.scaleSequential([0, data.length], themeConfig.scale)
          : null;

      data.forEach((d, i) => {
        const points = keys.map((k, idx) =>
          new THREE.Vector3(
            xScales[k](d[k]),
            yScale(k),
            idx * 4 - keys.length * 2
          )
        );

        let color = 0x475569;
        if (themeConfig.type === "gradient")
          color = new THREE.Color(themeConfig.colors[0]);
        if (themeConfig.type === "scale")
          color = new THREE.Color(colorScale(i));
        if (themeConfig.type === "solid")
          color = new THREE.Color(themeConfig.color);

        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        const material = new THREE.LineBasicMaterial({ color });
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
  }, [view, uiTheme, colorTheme]);



  return (
    <div className="bg-white p-6 rounded shadow">
      <h2 style={{ fontWeight: 700, marginBottom: 12 }}>
        Parallel Coordinates – Adaptive Visualization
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
          <label style={{ fontWeight: 600 }}>UI Theme: </label>
          <select value={uiTheme} onChange={e => setUiTheme(e.target.value)}>
            {Object.keys(UI_THEMES).map(t => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>

        <div>
          <label style={{ fontWeight: 600 }}>Color Theme: </label>
          <select value={colorTheme} onChange={e => setColorTheme(e.target.value)}>
            {Object.keys(COLOR_THEMES).map(t => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
      </div>

      {view === "2D" && <svg ref={svgRef} />}
      {view === "3D" && <div ref={threeRef} />}
    </div>
  );
}
