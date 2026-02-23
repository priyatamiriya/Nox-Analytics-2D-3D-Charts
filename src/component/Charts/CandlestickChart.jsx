import { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import * as THREE from "three";

const COLOR_THEMES = {
  Category10: d3.schemeCategory10,
  Tableau: d3.schemeTableau10,
  Set2: d3.schemeSet2,
};

const CandlestickChart = () => {
  const svgRef = useRef(null);
  const threeRef = useRef(null);

  const [theme, setTheme] = useState("Category10");
  const [view, setView] = useState("2D");

  /* ===================== 2D CANDLESTICK ===================== */
  useEffect(() => {
    if (view !== "2D") return;

    const width = 900;
    const height = 500;
    const margin = { top: 50, right: 40, bottom: 50, left: 60 };

    const svg = d3
      .select(svgRef.current)
      .attr("viewBox", [0, 0, width, height]);

    svg.selectAll("*").remove();

    d3.csv("/aapl.csv").then(data => {
      data.forEach(d => {
        d.date = new Date(d.date);
        d.open = +d.open;
        d.high = +d.high;
        d.low = +d.low;
        d.close = +d.close;
      });

      const x = d3.scaleBand()
        .domain(data.map(d => d.date))
        .range([margin.left, width - margin.right])
        .padding(0.4);

      const y = d3.scaleLinear()
        .domain([
          d3.min(data, d => d.low),
          d3.max(data, d => d.high)
        ])
        .nice()
        .range([height - margin.bottom, margin.top]);

      svg.append("g")
        .attr("transform", `translate(0,${height - margin.bottom})`)
        .call(d3.axisBottom(x).tickFormat(d3.timeFormat("%b %d")));

      svg.append("g")
        .attr("transform", `translate(${margin.left},0)`)
        .call(d3.axisLeft(y));

      // Wicks
      svg.append("g")
        .selectAll("line")
        .data(data)
        .enter()
        .append("line")
        .attr("x1", d => x(d.date) + x.bandwidth()/2)
        .attr("x2", d => x(d.date) + x.bandwidth()/2)
        .attr("y1", d => y(d.high))
        .attr("y2", d => y(d.low))
        .attr("stroke", "#000");

      // Bodies
      svg.append("g")
        .selectAll("rect")
        .data(data)
        .enter()
        .append("rect")
        .attr("x", d => x(d.date))
        .attr("y", d => y(Math.max(d.open, d.close)))
        .attr("width", x.bandwidth())
        .attr("height", d => Math.abs(y(d.open) - y(d.close)))
        .attr("fill", d =>
          d.close > d.open ? "#22c55e" : "#ef4444"
        );
    });

  }, [theme, view]);



  /* ===================== TRUE 3D CANDLESTICK ===================== */
  useEffect(() => {
    if (view !== "3D") return;

    threeRef.current.innerHTML = "";

    const width = 1000;
    const height = 600;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xffffff);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 10, 20);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    threeRef.current.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    const light = new THREE.DirectionalLight(0xffffff, 1);
    light.position.set(10, 15, 10);
    scene.add(light);

    scene.add(new THREE.AxesHelper(10)); // X Y Z visible

    d3.csv("/aapl.csv").then(data => {
      data.forEach(d => {
        d.open = +d.open;
        d.high = +d.high;
        d.low = +d.low;
        d.close = +d.close;
      });

      const spacing = 2;

      data.forEach((d, i) => {
        const height = Math.abs(d.close - d.open) * 0.1;
        const color = d.close > d.open ? 0x22c55e : 0xef4444;

        const geometry = new THREE.BoxGeometry(1, height, 1);
        const material = new THREE.MeshStandardMaterial({ color });
        const box = new THREE.Mesh(geometry, material);

        box.position.set(
          i * spacing - data.length,
          (d.open + d.close) * 0.05,
          0
        );

        scene.add(box);

        // Wick
        const wickHeight = (d.high - d.low) * 0.1;
        const wickGeo = new THREE.BoxGeometry(0.1, wickHeight, 0.1);
        const wick = new THREE.Mesh(
          wickGeo,
          new THREE.MeshStandardMaterial({ color: 0x000000 })
        );

        wick.position.set(
          i * spacing - data.length,
          (d.high + d.low) * 0.05,
          0
        );

        scene.add(wick);
      });
    });

    const animate = () => {
      requestAnimationFrame(animate);
      scene.rotation.y += 0.005; // slow rotate
      renderer.render(scene, camera);
    };
    animate();

  }, [theme, view]);



  return (
    <div className="bg-white p-6 rounded-lg shadow">
      <h2 className="text-lg font-semibold mb-4">
        Candlestick Chart 
      </h2>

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

export default CandlestickChart;
