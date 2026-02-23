import { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import * as THREE from "three";

const COLOR_THEMES = {
  Rainbow: n => d3.quantize(d3.interpolateRainbow, n),
  Tableau: n => d3.schemeTableau10.slice(0, n),
  Category10: n => d3.schemeCategory10.slice(0, n),
};

const DirectedChordDiagram1 = () => {
  const svgRef = useRef(null);
  const threeRef = useRef(null);

  const [theme, setTheme] = useState("Rainbow");
  const [view, setView] = useState("2D"); // 2D | 3D

  /* ========================== 2D CHORD (UNCHANGED) ========================== */
  useEffect(() => {
    if (view !== "2D") return;

    const width = 600;
    const height = 600;
    const innerRadius = Math.min(width, height) * 0.5 - 70;
    const outerRadius = innerRadius + 10;

    d3.select(svgRef.current).selectAll("*").remove();

    d3.csv("/flare-imports.csv", d => ({
      source: d.source,
      target: d.target,
      value: +d.value,
    })).then(data => {
      const names = d3.sort(
        d3.union(data.map(d => d.source), data.map(d => d.target))
      );

      const index = new Map(names.map((n, i) => [n, i]));
      const matrix = Array.from({ length: names.length }, () =>
        Array(names.length).fill(0)
      );

      data.forEach(d => {
        matrix[index.get(d.source)][index.get(d.target)] += d.value;
      });

      const chord = d3.chordDirected()
        .padAngle(10 / innerRadius)
        .sortSubgroups(d3.descending)
        .sortChords(d3.descending);

      const arc = d3.arc()
        .innerRadius(innerRadius)
        .outerRadius(outerRadius);

      const ribbon = d3.ribbonArrow()
        .radius(innerRadius - 1)
        .padAngle(1 / innerRadius);

      const colors = COLOR_THEMES[theme](names.length);

      const svg = d3.select(svgRef.current)
        .append("svg")
        .attr("width", width)
        .attr("height", height)
        .attr("viewBox", [-width / 2, -height / 2, width, height]);

      const chords = chord(matrix);

      // GROUP ARCS
      const group = svg.append("g")
        .selectAll("g")
        .data(chords.groups)
        .join("g");

      group.append("path")
        .attr("fill", d => colors[d.index])
        .attr("d", arc);

      // LABELS
      group.append("text")
        .each(d => (d.angle = (d.startAngle + d.endAngle) / 2))
        .attr("dy", "0.35em")
        .attr("transform", d => `
          rotate(${(d.angle * 180 / Math.PI - 90)})
          translate(${outerRadius + 6})
          ${d.angle > Math.PI ? "rotate(180)" : ""}
        `)
        .attr("text-anchor", d => (d.angle > Math.PI ? "end" : "start"))
        .style("font-size", "11px")
        .style("font-weight", "600")
        .text(d => names[d.index]);

      // RIBBONS
      svg.append("g")
        .attr("fill-opacity", 0.75)
        .selectAll("path")
        .data(chords)
        .join("path")
        .attr("fill", d => colors[d.target.index])
        .attr("d", ribbon);
    });
  }, [theme, view]);

  /* ========================== TRUE 3D (Z-AXIS) ========================== */
  useEffect(() => {
    if (view !== "3D") return;

    threeRef.current.innerHTML = "";

    const width = 700;
    const height = 500;
    const radius = 4;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xffffff);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 6, 12);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    threeRef.current.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.8));
    const light = new THREE.DirectionalLight(0xffffff, 1);
    light.position.set(10, 10, 10);
    scene.add(light);

    // Z-AXIS visible
    scene.add(new THREE.AxesHelper(5));

    d3.csv("/flare-imports.csv", d => ({
      source: d.source,
      target: d.target,
      value: +d.value,
    })).then(data => {
      const names = Array.from(
        new Set(data.flatMap(d => [d.source, d.target]))
      );

      const angle = d3.scaleBand()
        .domain(names)
        .range([0, Math.PI * 2]);

      const pos = {};
      names.forEach(n => {
        const a = angle(n);
        pos[n] = {
          x: Math.cos(a) * radius,
          y: Math.sin(a) * radius,
        };
      });

      // Nodes
      names.forEach(n => {
        const node = new THREE.Mesh(
          new THREE.SphereGeometry(0.12, 16, 16),
          new THREE.MeshStandardMaterial({ color: 0x2563eb })
        );
        node.position.set(pos[n].x, pos[n].y, 0);
        scene.add(node);
      });

      // Links → Z-axis = value
      data.forEach(d => {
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

        const mesh = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 20, 0.04, 8, false),
          new THREE.MeshStandardMaterial({ color: 0x16a34a })
        );
        scene.add(mesh);
      });
    });

    const animate = () => {
      requestAnimationFrame(animate);
      renderer.render(scene, camera);
    };
    animate();
  }, [view]);

  return (
    <div className="bg-white p-6 rounded-lg shadow">
      <h2 className="text-lg font-semibold mb-4">
        Chord Dependency Diagram
      </h2>

      {/* CONTROLS */}
      <div className="flex gap-6 mb-4">
        <div>
          <label className="font-semibold mr-2">Color:</label>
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

export default DirectedChordDiagram1;
