import { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import * as THREE from "three";

const COLOR_THEMES = {
  Blue: "#5a5b5cff",
  Green: "#16a34a",
  Orange: "#ea580c",
  Purple: "#7c3aed",
};

const COLOR_THEMES_3D = {
  Blue: 0x5a5b5c,
  Green: 0x16a34a,
  Orange: 0xea580c,
  Purple: 0x7c3aed,
};

const HorizontalBarChart = () => {
  const svgRef = useRef(null);
  const threeRef = useRef(null);

  const [color, setColor] = useState("Blue");
  const [view, setView] = useState("2D"); // 2D / 3D

  /* ===================== 2D (UNCHANGED) ===================== */
  useEffect(() => {
    if (view !== "2D") return;

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    d3.csv("/alphabet.csv").then(rows => {
      const [letterCol, freqCol] = rows.columns;

      const data = rows
        .map(d => ({
          letter: d[letterCol],
          frequency: +String(d[freqCol]).replace("%", "")
        }))
        .filter(d => d.letter && !isNaN(d.frequency));

      const barHeight = 18;
      const margin = { top: 40, right: 40, bottom: 20, left: 40 };
      const width = 900;
      const height =
        Math.ceil((data.length + 0.1) * barHeight) +
        margin.top +
        margin.bottom;

      const sorted = [...data].sort((a, b) => b.frequency - a.frequency);

      const x = d3.scaleLinear()
        .domain([0, d3.max(sorted, d => d.frequency)])
        .range([margin.left, width - margin.right]);

      const y = d3.scaleBand()
        .domain(sorted.map(d => d.letter))
        .range([margin.top, height - margin.bottom])
        .padding(0.35);

      const format = d3.format(".1%");

      svg
        .attr("viewBox", `0 0 ${width} ${height}`)
        .style("background", "white")
        .style("font", "11px sans-serif");

      // 🟦 Bars
      svg.append("g")
        .selectAll("rect")
        .data(sorted)
        .join("rect")
        .attr("x", x(0))
        .attr("y", d => y(d.letter))
        .attr("height", y.bandwidth())
        .attr("fill", COLOR_THEMES[color])
        .attr("width", 0)
        .transition()
        .duration(900)
        .ease(d3.easeCubicOut)
        .attr("width", d => x(d.frequency) - x(0));

      // 🔢 Value labels
      svg.append("g")
        .selectAll("text")
        .data(sorted)
        .join("text")
        .attr("x", d => x(d.frequency) - 4)
        .attr("y", d => y(d.letter) + y.bandwidth() / 2)
        .attr("dy", "0.35em")
        .attr("text-anchor", "end")
        .attr("fill", "white")
        .text(d => format(d.frequency))
        .filter(d => x(d.frequency) - x(0) < 35)
        .attr("x", d => x(d.frequency) + 4)
        .attr("text-anchor", "start")
        .attr("fill", "#111");

      // Axes
      svg.append("g")
        .attr("transform", `translate(0,${margin.top})`)
        .call(d3.axisTop(x).ticks(10, "%"))
        .call(g => g.select(".domain").remove());

      svg.append("g")
        .attr("transform", `translate(${margin.left},0)`)
        .call(d3.axisLeft(y).tickSize(0))
        .call(g => g.select(".domain").remove());

      // Title
      svg.append("text")
        .attr("x", margin.left)
        .attr("y", 18)
        .attr("font-weight", 600)
        .text("Relative Frequency of Letters in English Language");
    });
  }, [color, view]);

  /* ===================== TRUE 3D (Z-AXIS ONLY) ===================== */
  useEffect(() => {
    if (view !== "3D") return;

    threeRef.current.innerHTML = "";

    const width = 900;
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

    // 🔑 TRUE Z AXIS
    scene.add(new THREE.AxesHelper(8));

    d3.csv("/alphabet.csv").then(rows => {
      const [letterCol, freqCol] = rows.columns;

      const data = rows
        .map(d => ({
          letter: d[letterCol],
          frequency: +String(d[freqCol]).replace("%", "")
        }))
        .filter(d => d.letter && !isNaN(d.frequency));

      data.forEach((d, i) => {
        const zDepth = d.frequency * 0.05 + 0.1;

        const bar = new THREE.Mesh(
          new THREE.BoxGeometry(0.8, 0.6, zDepth), // Z = value
          new THREE.MeshStandardMaterial({
            color: COLOR_THEMES_3D[color]
          })
        );

        bar.position.set(i * 1.1, 0, zDepth / 2);
        scene.add(bar);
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
        Horizontal Bar Chart
      </h2>

      {/* CONTROLS */}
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

export default HorizontalBarChart;
