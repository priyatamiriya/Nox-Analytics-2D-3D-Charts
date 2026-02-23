import { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import * as THREE from "three";

const COLOR_THEMES = {
  Category10: d3.schemeCategory10,
  Tableau: d3.schemeTableau10,
  Set2: d3.schemeSet2,
};

const DirectedChordDiagram = () => {
  const svgRef = useRef(null);
  const threeRef = useRef(null);

  const [theme, setTheme] = useState("Category10");
  const [view, setView] = useState("2D"); // 2D / 3D

  /* ===================== 2D (YOUR ORIGINAL CODE – UNCHANGED) ===================== */
  useEffect(() => {
    if (view !== "2D") return;

    const width = 600;
    const height = 600;
    const outerRadius = Math.min(width, height) * 0.4;
    const innerRadius = outerRadius - 30;

    const svg = d3
      .select(svgRef.current)
      .attr("viewBox", [-width / 2, -height / 2, width, height]);

    svg.selectAll("*").remove();

    d3.csv("/debt.csv").then(data => {
      data.forEach(d => (d.value = +d.value));

      const nodes = Array.from(
        new Set(data.flatMap(d => [d.source, d.target]))
      );

      const index = new Map(nodes.map((d, i) => [d, i]));
      const matrix = Array.from({ length: nodes.length }, () =>
        Array(nodes.length).fill(0)
      );

      data.forEach(d => {
        matrix[index.get(d.source)][index.get(d.target)] = d.value;
      });

      const color = d3
        .scaleOrdinal()
        .domain(d3.range(nodes.length))
        .range(COLOR_THEMES[theme]);

      const chord = d3
        .chordDirected()
        .padAngle(0.05)
        .sortSubgroups(d3.descending);

      const arc = d3.arc()
        .innerRadius(innerRadius)
        .outerRadius(outerRadius);

      const ribbon = d3.ribbonArrow()
        .radius(innerRadius - 1)
        .padAngle(1 / innerRadius);

      const chords = chord(matrix);

      const group = svg.append("g")
        .selectAll("g")
        .data(chords.groups)
        .enter()
        .append("g");

      group.append("path")
        .attr("d", arc)
        .attr("fill", d => color(d.index));

      svg.append("g")
        .selectAll("path")
        .data(chords)
        .enter()
        .append("path")
        .attr("d", ribbon)
        .attr("fill", d => color(d.source.index))
        .attr("opacity", 0.8);



         // 🔤 EDGE LABELS (ALWAYS VISIBLE)
svg.append("g")
  .selectAll("text")
  .data(chords.groups)
  .enter()
  .append("text")
  .each(d => (d.angle = (d.startAngle + d.endAngle) / 2))
  .attr("dy", ".35em")
  .attr("transform", d => `
    rotate(${(d.angle * 180) / Math.PI - 90})
    translate(${outerRadius + 14})
    ${d.angle > Math.PI ? "rotate(180)" : ""}
  `)
  .style("text-anchor", d => (d.angle > Math.PI ? "end" : "start"))
  .style("font-size", "11px")
  .style("font-weight", "600")
  .text(d => nodes[d.index]);

  
    });
  }, [theme, view]);

 


  /* ===================== TRUE 3D (Z-AXIS ONLY ADDED) ===================== */
  useEffect(() => {
    if (view !== "3D") return;

    threeRef.current.innerHTML = "";

    const width = 900;
    const height = 600;
    const radius = 4.5;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xffffff);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 7, 14);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    threeRef.current.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    const light = new THREE.DirectionalLight(0xffffff, 1);
    light.position.set(10, 15, 10);
    scene.add(light);

    scene.add(new THREE.AxesHelper(6)); // X Y Z

    d3.csv("/debt.csv").then(data => {
      data.forEach(d => (d.value = +d.value));

      const nodes = Array.from(
        new Set(data.flatMap(d => [d.source, d.target]))
      );

      const colors = COLOR_THEMES[theme];

      const angle = d3.scaleBand()
        .domain(nodes)
        .range([0, Math.PI * 2]);

      const pos = {};
      nodes.forEach(n => {
        const a = angle(n);
        pos[n] = {
          x: Math.cos(a) * radius,
          y: Math.sin(a) * radius,
        };
      });

      // Nodes on circle edge
      nodes.forEach((n, i) => {
        const node = new THREE.Mesh(
          new THREE.SphereGeometry(0.12, 16, 16),
          new THREE.MeshStandardMaterial({
            color: new THREE.Color(colors[i % colors.length]),
          })
        );
        node.position.set(pos[n].x, pos[n].y, 0);
        scene.add(node);
      });

      // Directed links → Z axis = value
      data.forEach((d, i) => {
        const s = pos[d.source];
        const t = pos[d.target];
        const z = d.value * 0.05;

        const curve = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(s.x, s.y, 0),
          new THREE.Vector3(
            (s.x + t.x) / 2,
            (s.y + t.y) / 2,
            z
          ),
          new THREE.Vector3(t.x, t.y, 0)
        );

        const tube = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 24, 0.04, 8, false),
          new THREE.MeshStandardMaterial({
            color: new THREE.Color(colors[i % colors.length]),
          })
        );
        scene.add(tube);
      });
    });

    const animate = () => {
      requestAnimationFrame(animate);
      renderer.render(scene, camera);
    };
    animate();
  }, [theme, view]);

  return (
    <div className="bg-white p-6 rounded-lg shadow">
      <h2 className="text-lg font-semibold mb-4">
        Directed Chord Diagram
      </h2>

      {/* 🔽 CONTROLS (UNCHANGED) */}
      <div className="flex gap-6 mb-4">
        <div>
          <label className="font-semibold mr-2">Color Theme:</label>
          <select value={theme} onChange={e => setTheme(e.target.value)}>
            {Object.keys(COLOR_THEMES).map(t => (
              <option key={t} value={t}>{t}</option>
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

      {view === "2D" && <svg ref={svgRef} width="100%" height="600" />}
      {view === "3D" && <div ref={threeRef} />}
    </div>
  );
};

export default DirectedChordDiagram;
