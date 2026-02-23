import { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import * as THREE from "three";

/* 🎨 COLOR THEMES */
const COLOR_THEMES = {
  Classic: {
    "CD": 0x2563eb,
    "Vinyl": 0x16a34a,
    "Download": 0xea580c,
    "Streaming": 0x7c3aed,
  },
  Warm: {
    "CD": 0xf97316,
    "Vinyl": 0xfacc15,
    "Download": 0xef4444,
    "Streaming": 0xa855f7,
  }
};

const MusicRevenueStackedBar = () => {
  const svgRef = useRef(null);
  const threeRef = useRef(null);

  const [view, setView] = useState("2D");
  const [theme, setTheme] = useState("Classic");

  /* ========================= 2D STACKED BAR ========================= */
  useEffect(() => {
    if (view !== "2D") return;

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const width = 900;
    const height = 500;
    const margin = { top: 40, right: 20, bottom: 40, left: 60 };

    svg.attr("width", width).attr("height", height);

    d3.csv("/music.csv").then(raw => {
      const data = raw.map(d => ({
        year: +d.Year,
        format: d.Format,
        value: +d["Revenue (Inflation Adjusted)"]
      }));

      const formats = Array.from(new Set(data.map(d => d.format)));
      const years = Array.from(new Set(data.map(d => d.year))).sort();

      const stackedData = d3.stack()
        .keys(formats)
        .value((year, key) =>
          data.find(d => d.year === year && d.format === key)?.value || 0
        )(years);

      const x = d3.scaleBand()
        .domain(years)
        .range([margin.left, width - margin.right])
        .padding(0.2);

      const y = d3.scaleLinear()
        .domain([0, d3.max(stackedData, s => d3.max(s, d => d[1]))])
        .nice()
        .range([height - margin.bottom, margin.top]);

      const color = d3.scaleOrdinal()
        .domain(formats)
        .range(formats.map(f => COLOR_THEMES[theme][f] || 0x999999)
          .map(c => d3.color(`#${c.toString(16)}`)));

      svg.append("g")
        .selectAll("g")
        .data(stackedData)
        .join("g")
        .attr("fill", d => color(d.key))
        .selectAll("rect")
        .data(d => d)
        .join("rect")
        .attr("x", d => x(d.data))
        .attr("y", d => y(d[1]))
        .attr("height", d => y(d[0]) - y(d[1]))
        .attr("width", x.bandwidth())
        .append("title")
        .text(d => `${d[1] - d[0]}`);

      svg.append("g")
        .attr("transform", `translate(0,${height - margin.bottom})`)
        .call(d3.axisBottom(x));

      svg.append("g")
        .attr("transform", `translate(${margin.left},0)`)
        .call(d3.axisLeft(y));
    });
  }, [view, theme]);

  /* ========================= REAL 3D STACKED BAR ========================= */
  useEffect(() => {
    if (view !== "3D") return;

    threeRef.current.innerHTML = "";

    const width = 900;
    const height = 500;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xffffff);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(14, 14, 20);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    threeRef.current.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    const light = new THREE.DirectionalLight(0xffffff, 0.8);
    light.position.set(10, 20, 10);
    scene.add(light);

    // REAL XYZ AXIS
    scene.add(new THREE.AxesHelper(10));

    d3.csv("/music.csv").then(raw => {
      const data = raw.map(d => ({
        year: +d.Year,
        format: d.Format,
        value: +d["Revenue (Inflation Adjusted)"]
      }));

      const years = Array.from(new Set(data.map(d => d.year))).sort();
      const formats = Array.from(new Set(data.map(d => d.format)));

      years.forEach((year, xIndex) => {
        let yOffset = 0;

        formats.forEach(format => {
          const record = data.find(
            d => d.year === year && d.format === format
          );
          if (!record) return;

          const heightY = record.value * 0.000000002;

          const bar = new THREE.Mesh(
            new THREE.BoxGeometry(0.8, heightY, 0.8),
            new THREE.MeshStandardMaterial({
              color: COLOR_THEMES[theme][format] || 0x999999
            })
          );

          bar.position.set(
            xIndex * 1.2,
            yOffset + heightY / 2,
            0
          );

          yOffset += heightY;
          scene.add(bar);
        });
      });
    });

    const animate = () => {
      requestAnimationFrame(animate);
      renderer.render(scene, camera);
    };
    animate();
  }, [view, theme]);

  return (
    <div className="bg-white p-6 rounded-lg shadow">
      <h2 className="text-lg font-semibold mb-4">
        Music Revenue – Stacked Bar 
      </h2>

      {/* CONTROLS */}
      <div className="flex gap-6 mb-4">
        <div>
          <label><b>View:</b></label>
          <select value={view} onChange={e => setView(e.target.value)}>
            <option value="2D">2D</option>
            <option value="3D">3D</option>
          </select>
        </div>

        <div>
          <label><b>Color Theme:</b></label>
          <select value={theme} onChange={e => setTheme(e.target.value)}>
            {Object.keys(COLOR_THEMES).map(t => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </div>
      </div>

      {view === "2D" && <svg ref={svgRef} />}
      {view === "3D" && <div ref={threeRef} />}
    </div>
  );
};

export default MusicRevenueStackedBar;
