import React, { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import * as THREE from "three";

const COLOR_SCHEMES = {
  Tableau: d3.schemeTableau10,
  Set2: d3.schemeSet2,
  Pastel1: d3.schemePastel1,
};

const StackedNormalizedBarChart = ({
  csvPath = "/us-population-state-age.csv",
}) => {
  const svgRef = useRef(null);
  const threeRef = useRef(null);

  const [scheme, setScheme] = useState("Tableau");
  const [view, setView] = useState("2D"); // 2D | 3D
  const [rows, setRows] = useState([]);

  /* ---------- LOAD LIVE CSV ---------- */
  useEffect(() => {
    d3.csv(csvPath, d3.autoType).then(setRows);
  }, [csvPath]);

  /* ---------- 2D (D3) ---------- */
  useEffect(() => {
    if (view !== "2D" || !rows.length) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const width = 1000;
    const margin = { top: 50, right: 30, bottom: 20, left: 80 };

    const ageKeys = Object.keys(rows[0]).filter(k => k !== "name");

    const series = d3.stack()
      .keys(ageKeys)
      .offset(d3.stackOffsetExpand)(rows);

    const height = rows.length * 25 + margin.top + margin.bottom;

    svg.attr("width", width).attr("height", height).style("background", "white");

    const x = d3.scaleLinear().domain([0, 1]).range([margin.left, width - margin.right]);
    const y = d3.scaleBand().domain(rows.map(d => d.name))
      .range([margin.top, height - margin.bottom]).padding(0.1);

    const color = d3.scaleOrdinal().domain(ageKeys).range(COLOR_SCHEMES[scheme]);

    svg.append("g")
      .selectAll("g")
      .data(series)
      .join("g")
      .attr("fill", d => color(d.key))
      .selectAll("rect")
      .data(d => d)
      .join("rect")
      .attr("x", d => x(d[0]))
      .attr("y", d => y(d.data.name))
      .attr("width", d => x(d[1]) - x(d[0]))
      .attr("height", y.bandwidth())
      .append("title")
      .text(d => `${((d[1]-d[0])*100).toFixed(1)}%`);

    svg.append("g")
      .attr("transform", `translate(0,${margin.top})`)
      .call(d3.axisTop(x).ticks(5, "%"))
      .call(g => g.select(".domain").remove());

    svg.append("g")
      .attr("transform", `translate(${margin.left},0)`)
      .call(d3.axisLeft(y))
      .call(g => g.select(".domain").remove());
  }, [view, scheme, rows]);

  /* ---------- TRUE 3D (Z-AXIS) ---------- */
  useEffect(() => {
    if (view !== "3D" || !rows.length) return;

    threeRef.current.innerHTML = "";

    const width = 1000;
    const height = 550;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xffffff);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(10, 10, 14);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    threeRef.current.appendChild(renderer.domElement);

    scene.add(new THREE.DirectionalLight(0xffffff, 1));
    scene.add(new THREE.AxesHelper(8)); // X Y Z visible

    const ageKeys = Object.keys(rows[0]).filter(k => k !== "name");
    const colors = COLOR_SCHEMES[scheme];

    // Build normalized values per row
    rows.forEach((row, rowIndex) => {
      const total = ageKeys.reduce((s, k) => s + row[k], 0);
      let acc = 0;

      ageKeys.forEach((ageKey, ageIndex) => {
        const frac = row[ageKey] / total; // 0..1
        const widthX = frac * 6;          // scale X
        const xCenter = acc + widthX / 2; // stack along X
        acc += widthX;

        const geom = new THREE.BoxGeometry(widthX, 0.5, 0.6);
        const mat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(colors[ageIndex % colors.length]),
        });
        const bar = new THREE.Mesh(geom, mat);

        // X = normalized stack, Y = state index, Z = age group index
        bar.position.set(xCenter, rowIndex, ageIndex);
        scene.add(bar);
      });
    });

    const animate = () => {
      requestAnimationFrame(animate);
      renderer.render(scene, camera);
    };
    animate();
  }, [view, scheme, rows]);

  return (
    <div className="bg-white p-6 rounded-lg shadow">
      <h2 className="text-lg font-semibold mb-4">
        100% Stacked Population by Age
      </h2>

      {/* 🔽 CONTROLS */}
      <div className="flex gap-6 mb-4 flex-wrap">
        <div>
          <label className="font-semibold mr-2">Color:</label>
          <select value={scheme} onChange={e => setScheme(e.target.value)}>
            {Object.keys(COLOR_SCHEMES).map(s => (
              <option key={s} value={s}>{s}</option>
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

export default StackedNormalizedBarChart;
