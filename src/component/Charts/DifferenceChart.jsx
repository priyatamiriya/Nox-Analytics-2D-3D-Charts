import React, { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import * as THREE from "three";

const COLOR_THEMES = {
  Default: { positive: "#f97316", negative: "#2563eb" },
  PurpleGreen: { positive: "#7c3aed", negative: "#22c55e" },
  RedBlue: { positive: "#dc2626", negative: "#2563eb" },
  TealPink: { positive: "#14b8a6", negative: "#ec4899" }
};

export default function DifferenceChart() {
  const svgRef = useRef(null);
  const threeRef = useRef(null);

  const [view, setView] = useState("2D");
  const [colorTheme, setColorTheme] = useState("Default");

  /* ======================= 2D DIFFERENCE CHART ======================= */
  useEffect(() => {
    if (view !== "2D") return;

    let isActive = true;

    const parseDate = d3.timeParse("%Y%m%d");
    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    d3.tsv("/weather.tsv", d => ({
      date: parseDate(d.date),
      sf: +d["San Francisco"],
      ny: +d["New York"]
    })).then(data => {
      if (!isActive) return;

      data = data.filter(d =>
        d.date instanceof Date &&
        !isNaN(d.sf) &&
        !isNaN(d.ny)
      );

      const width = 928;
      const height = 560;
      const margin = { top: 40, right: 20, bottom: 40, left: 60 };

      const colors = COLOR_THEMES[colorTheme];

      svg
        .attr("width", width)
        .attr("height", height)
        .style("background", "#fff");

      // TITLE
      svg.append("text")
        .attr("x", width / 2)
        .attr("y", 22)
        .attr("text-anchor", "middle")
        .attr("font-size", 16)
        .attr("font-weight", 600)
        .text("San Francisco vs New York – Temperature Difference");

      const x = d3.scaleTime()
        .domain(d3.extent(data, d => d.date))
        .range([margin.left, width - margin.right]);

      const y = d3.scaleLinear()
        .domain([
          d3.min(data, d => Math.min(d.sf, d.ny)),
          d3.max(data, d => Math.max(d.sf, d.ny))
        ])
        .nice()
        .range([height - margin.bottom, margin.top]);

      // AXES
      svg.append("g")
        .attr("transform", `translate(0,${height - margin.bottom})`)
        .call(d3.axisBottom(x))
        .call(g => g.select(".domain").remove());

      svg.append("g")
        .attr("transform", `translate(${margin.left},0)`)
        .call(d3.axisLeft(y))
        .call(g => g.select(".domain").remove());

      // AREAS
      svg.append("path")
        .datum(data)
        .attr("fill", colors.positive)
        .attr("opacity", 0.7)
        .attr("d",
          d3.area()
            .x(d => x(d.date))
            .y0(d => y(Math.min(d.sf, d.ny)))
            .y1(d => y(Math.max(d.sf, d.ny)))
        );

      // SF LINE
      svg.append("path")
        .datum(data)
        .attr("fill", "none")
        .attr("stroke", "#000")
        .attr("stroke-width", 1.5)
        .attr("d",
          d3.line()
            .x(d => x(d.date))
            .y(d => y(d.sf))
        );
    });

    return () => { isActive = false; };

  }, [view, colorTheme]);



  /* ======================= TRUE 3D DIFFERENCE CHART ======================= */
  useEffect(() => {
    if (view !== "3D") return;

    threeRef.current.innerHTML = "";

    const width = 928;
    const height = 560;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xffffff);

    const camera = new THREE.PerspectiveCamera(45, width / height, 1, 2000);
    camera.position.set(0, 80, 140);
    camera.lookAt(0, 30, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    threeRef.current.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.8));
    scene.add(new THREE.AxesHelper(80));

    const parseDate = d3.timeParse("%Y%m%d");
    const colors = COLOR_THEMES[colorTheme];

    d3.tsv("/weather.tsv", d => ({
      date: parseDate(d.date),
      sf: +d["San Francisco"],
      ny: +d["New York"]
    })).then(data => {

      data = data.filter(d =>
        d.date instanceof Date &&
        !isNaN(d.sf) &&
        !isNaN(d.ny)
      );

      const zScale = d3.scaleLinear()
        .domain(d3.extent(data, d => d.sf - d.ny))
        .range([-30, 30]);

      data.forEach((d, i) => {
        const diff = d.sf - d.ny;

        const geometry = new THREE.BoxGeometry(
          0.8,
          Math.abs(diff) / 4,
          Math.abs(zScale(diff))
        );

        const material = new THREE.MeshStandardMaterial({
          color: diff > 0 ? colors.positive : colors.negative
        });

        const bar = new THREE.Mesh(geometry, material);

        bar.position.set(
          i * 1.0 - data.length * 0.5,
          Math.abs(diff) / 8,
          zScale(diff) / 2
        );

        scene.add(bar);
      });
    });

    const animate = () => {
      requestAnimationFrame(animate);
      scene.rotation.y += 0.002;
      renderer.render(scene, camera);
    };
    animate();

    return () => renderer.dispose();

  }, [view, colorTheme]);



  return (
    <div className="bg-white p-6 rounded shadow">

      <h2 style={{ textAlign: "center", fontWeight: 700, marginBottom: 12 }}>
        Difference Chart 
      </h2>

      <div style={{ display: "flex", gap: 20, marginBottom: 12 }}>
        <select value={view} onChange={e => setView(e.target.value)}>
          <option value="2D">2D</option>
          <option value="3D">3D</option>
        </select>

        <select value={colorTheme} onChange={e => setColorTheme(e.target.value)}>
          {Object.keys(COLOR_THEMES).map(t => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>

      {view === "2D" && <svg ref={svgRef}></svg>}
      {view === "3D" && <div ref={threeRef}></div>}
    </div>
  );
}