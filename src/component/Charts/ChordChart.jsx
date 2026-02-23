import React, { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import * as THREE from "three";

const COLOR_THEMES = {
  Tableau: d3.schemeTableau10,
  Set2: d3.schemeSet2,
  Dark: d3.schemeDark2,
};

const ChordChart = ({ csvPath = "/limkar-chord-data.csv" }) => {
  const svgRef = useRef(null);
  const threeRef = useRef(null);

  const [view, setView] = useState("2D");   // 2D | 3D
  const [theme, setTheme] = useState("Tableau");

  /* ========================= 2D (D3 – ORIGINAL STYLE) ========================= */
  useEffect(() => {
    if (view !== "2D") return;

    const width = 650;
    const height = 650;
    const outerRadius = Math.min(width, height) * 0.45;
    const innerRadius = outerRadius - 30;

    d3.csv(csvPath).then(rows => {
      const names = Array.from(
        new Set(rows.flatMap(d => [d.source, d.target]))
      );

      const index = new Map(names.map((n, i) => [n, i]));
      const matrix = Array.from({ length: names.length }, () =>
        Array(names.length).fill(0)
      );

      rows.forEach(d => {
        matrix[index.get(d.source)][index.get(d.target)] += +d.value;
      });

      const svg = d3.select(svgRef.current);
      svg.selectAll("*").remove();

      const g = svg
        .attr("width", width)
        .attr("height", height)
        .append("g")
        .attr("transform", `translate(${width / 2},${height / 2})`);

      const color = d3.scaleOrdinal(COLOR_THEMES[theme]);

      const chord = d3.chord().padAngle(0.06);
      const chords = chord(matrix);

      const arc = d3.arc()
        .innerRadius(innerRadius)
        .outerRadius(outerRadius);

      const ribbon = d3.ribbon().radius(innerRadius);

      // arcs
      g.append("g")
        .selectAll("path")
        .data(chords.groups)
        .enter()
        .append("path")
        .attr("d", arc)
        .attr("fill", d => color(d.index));

      // labels (EDGE)
      g.append("g")
        .selectAll("text")
        .data(chords.groups)
        .enter()
        .append("text")
        .each(d => (d.angle = (d.startAngle + d.endAngle) / 2))
        .attr("dy", ".35em")
        .attr("transform", d => `
          rotate(${(d.angle * 180) / Math.PI - 90})
          translate(${outerRadius + 18})
          ${d.angle > Math.PI ? "rotate(180)" : ""}
        `)
        .style("text-anchor", d => (d.angle > Math.PI ? "end" : "start"))
        .style("font-size", "12px")
        .style("font-weight", "600")
        .text(d => names[d.index]);

      // ribbons
      g.append("g")
        .attr("fill-opacity", 0.75)
        .selectAll("path")
        .data(chords)
        .enter()
        .append("path")
        .attr("d", ribbon)
        .attr("fill", d => color(d.target.index));
    });
  }, [view, theme, csvPath]);

  /* ========================= 3D (TRUE Z-AXIS) ========================= */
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

    d3.csv(csvPath).then(rows => {
      const names = Array.from(
        new Set(rows.flatMap(d => [d.source, d.target]))
      );

      const colors = COLOR_THEMES[theme];

      // angles for edge placement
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

      // nodes
      names.forEach((n, i) => {
        const node = new THREE.Mesh(
          new THREE.SphereGeometry(0.12, 16, 16),
          new THREE.MeshStandardMaterial({
            color: new THREE.Color(colors[i % colors.length]),
          })
        );
        node.position.set(pos[n].x, pos[n].y, 0);
        scene.add(node);
      });

      // labels (EDGE – CSV NAMES)
      names.forEach(n => {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        ctx.font = "28px Arial";
        ctx.fillStyle = "#111";
        ctx.fillText(n, 0, 30);

        const texture = new THREE.CanvasTexture(canvas);
        const sprite = new THREE.Sprite(
          new THREE.SpriteMaterial({ map: texture })
        );

        sprite.scale.set(1.8, 0.6, 1);
        sprite.position.set(
          pos[n].x * 1.15,
          pos[n].y * 1.15,
          0
        );
        scene.add(sprite);
      });

      // links (Z-axis = value)
      rows.forEach((d, i) => {
        const src = pos[d.source];
        const tgt = pos[d.target];
        const z = +d.value * 0.05;

        const curve = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(src.x, src.y, 0),
          new THREE.Vector3(
            (src.x + tgt.x) / 2,
            (src.y + tgt.y) / 2,
            z
          ),
          new THREE.Vector3(tgt.x, tgt.y, 0)
        );

        const mesh = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 24, 0.04, 8, false),
          new THREE.MeshStandardMaterial({
            color: new THREE.Color(colors[i % colors.length]),
          })
        );
        scene.add(mesh);
      });
    });

    const animate = () => {
      requestAnimationFrame(animate);
      renderer.render(scene, camera);
    };
    animate();
  }, [view, theme, csvPath]);

  return (
    <div className="bg-white p-4 rounded shadow">
      {/* 🔽 CONTROLS */}
      <div style={{ display: "flex", gap: 20, marginBottom: 12 }}>
        <div>
          <b>View:</b>{" "}
          <select value={view} onChange={e => setView(e.target.value)}>
            <option value="2D">2D</option>
            <option value="3D">3D</option>
          </select>
        </div>

        <div>
          <b>Color Theme:</b>{" "}
          <select value={theme} onChange={e => setTheme(e.target.value)}>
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
};

export default ChordChart;
