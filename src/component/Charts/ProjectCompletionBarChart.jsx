import { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import * as THREE from "three";

const COLOR_THEMES = {
  Blue: "#2563eb",
  Green: "#22c55e",
  Orange: "#fb923c",
  Purple: "#a855f7",
};

const COLOR_THEMES_3D = {
  Blue: 0x2563eb,
  Green: 0x22c55e,
  Orange: 0xfb923c,
  Purple: 0xa855f7,
};

const ProjectCompletionBarChart = () => {
  const svgRef = useRef(null);
  const threeRef = useRef(null);

  const [color, setColor] = useState("Blue");
  const [view, setView] = useState("2D");

  /* ========================= 2D BAR CHART ========================= */
  useEffect(() => {
    if (view !== "2D") return;

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const width = 1000;
    const height = 400;

    // 🔑 BIG LEFT MARGIN FOR NAMES
    const margin = { top: 40, right: 30, bottom: 30, left: 260 };

    svg.attr("width", width).attr("height", height);

    fetch("/alphabet.csv")
      .then(res => res.text())
      .then(text => {
        const rows = d3.csvParse(text);
        const [labelCol, valueCol] = rows.columns;

        const data = rows
          .map(d => ({
            label: d[labelCol],
            value: +String(d[valueCol]).replace("%", ""),
          }))
          .filter(d => d.label && !isNaN(d.value));

        if (!data.length) return;

        const x = d3.scaleLinear()
          .domain([0, d3.max(data, d => d.value)])
          .range([margin.left, width - margin.right]);

        const y = d3.scaleBand()
          .domain(data.map(d => d.label))
          .range([margin.top, height - margin.bottom])
          .padding(0.3);

        // 🟦 BARS
        svg.append("g")
          .selectAll("rect")
          .data(data)
          .enter()
          .append("rect")
          .attr("x", margin.left)
          .attr("y", d => y(d.label))
          .attr("width", d => x(d.value) - margin.left)
          .attr("height", y.bandwidth())
          .attr("fill", COLOR_THEMES[color]);

        // 🏷️ CSV NAMES — ALWAYS VISIBLE
        svg.append("g")
          .selectAll("text.label")
          .data(data)
          .enter()
          .append("text")
          .attr("x", margin.left - 12)
          .attr("y", d => y(d.label) + y.bandwidth() / 2)
          .attr("dy", "0.35em")
          .attr("text-anchor", "end")
          .style("font-size", "13px")
          .style("font-weight", "600")
          .style("fill", "#111")
          .text(d => d.label);

        // ⬆ X AXIS ONLY
        svg.append("g")
          .attr("transform", `translate(0,${margin.top})`)
          .call(d3.axisTop(x));
      });
  }, [color, view]);

  /* ========================= TRUE 3D (Z-AXIS) ========================= */
  useEffect(() => {
    if (view !== "3D") return;

    threeRef.current.innerHTML = "";

    const width = 1000;
    const height = 500;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xffffff);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(10, 10, 16);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    threeRef.current.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    const light = new THREE.DirectionalLight(0xffffff, 1);
    light.position.set(10, 15, 10);
    scene.add(light);

    // X Y Z axes
    scene.add(new THREE.AxesHelper(8));

    fetch("/alphabet.csv")
      .then(res => res.text())
      .then(text => {
        const rows = d3.csvParse(text);
        const [labelCol, valueCol] = rows.columns;

        const data = rows
          .map(d => ({
            label: d[labelCol],
            value: +String(d[valueCol]).replace("%", ""),
          }))
          .filter(d => d.label && !isNaN(d.value));

        data.forEach((d, i) => {
          const h = d.value * 0.05 + 0.1;

          // 🟩 BAR
          const bar = new THREE.Mesh(
            new THREE.BoxGeometry(0.8, h, 0.8),
            new THREE.MeshStandardMaterial({
              color: COLOR_THEMES_3D[color],
            })
          );
          bar.position.set(i * 1.2, h / 2, 0);
          scene.add(bar);

          // 🔢 VALUE LABEL (3D)
          const canvas = document.createElement("canvas");
          const ctx = canvas.getContext("2d");
          ctx.font = "28px Arial";
          ctx.fillStyle = "#111";
          ctx.fillText(d.value, 0, 30);

          const texture = new THREE.CanvasTexture(canvas);
          const sprite = new THREE.Sprite(
            new THREE.SpriteMaterial({ map: texture })
          );
          sprite.scale.set(1.2, 0.6, 1);
          sprite.position.set(i * 1.2, h + 0.4, 0);
          scene.add(sprite);
        });
      });

    const animate = () => {
      requestAnimationFrame(animate);
      renderer.render(scene, camera);
    };
    animate();
  }, [color, view]);

  return (
    <div className="bg-white p-6 rounded-lg shadow">
      <h2 className="text-lg font-semibold mb-4">
        Project Completion Bar Chart
      </h2>

      {/* 🔽 CONTROLS */}
      <div className="flex gap-6 mb-4">
        <div>
          <label className="font-semibold mr-2">Color:</label>
          <select value={color} onChange={e => setColor(e.target.value)}>
            {Object.keys(COLOR_THEMES).map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="font-semibold mr-2">View:</label>
          <select value={view} onChange={e => setView(e.target.value)}>
            <option value="2D">2D</option>
            <option value="3D">3D</option>
          </select>
        </div>
      </div>

      {view === "2D" && <svg ref={svgRef} />}
      {view === "3D" && <div ref={threeRef} />}
    </div>
  );
};

export default ProjectCompletionBarChart;
