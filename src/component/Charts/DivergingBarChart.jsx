import { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import * as THREE from "three";

const COLOR_SCHEMES = {
  RedBlue: d3.schemeRdBu,
  PurpleGreen: d3.schemePRGn,
  BrownBlueGreen: d3.schemeBrBG,
};

const COLOR_SCHEMES_3D = {
  RedBlue: [0xb91c1c, 0x1d4ed8],
  PurpleGreen: [0x7c3aed, 0x16a34a],
  BrownBlueGreen: [0x92400e, 0x065f46],
};

const DivergingBarChart = () => {
  const svgRef = useRef(null);
  const threeRef = useRef(null);

  const [metric, setMetric] = useState("relative"); // absolute | relative
  const [scheme, setScheme] = useState("RedBlue");
  const [view, setView] = useState("2D"); // 2D | 3D

  /* ========================= 2D (UNCHANGED) ========================= */
  useEffect(() => {
    if (view !== "2D") return;

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const width = 928;
    const barHeight = 25;
    const margin = { top: 40, right: 60, bottom: 10, left: 60 };

    d3.tsv("/state-population-2010-2019.tsv", d3.autoType).then(states => {
      const data = d3
        .sort(states, d => d[2019] - d[2010])
        .map(d => ({
          State: d.State,
          value:
            metric === "absolute"
              ? d[2019] - d[2010]
              : (d[2019] - d[2010]) / d[2010],
        }));

      const height =
        Math.ceil((data.length + 0.1) * barHeight) +
        margin.top +
        margin.bottom;

      const x = d3.scaleLinear()
        .domain(d3.extent(data, d => d.value))
        .nice()
        .range([margin.left, width - margin.right]);

      const y = d3.scaleBand()
        .domain(data.map(d => d.State))
        .range([margin.top, height - margin.bottom])
        .padding(0.1);

      const format = d3.format(metric === "absolute" ? "+,d" : "+.1%");
      const tickFormat =
        metric === "absolute"
          ? d3.formatPrefix("+.1", 1e6)
          : d3.format("+.0%");

      svg
        .attr("viewBox", `0 0 ${width} ${height}`)
        .style("background", "white")
        .style("font", "10px sans-serif");

      const colors = COLOR_SCHEMES[scheme][3];

      // BARS
      svg.append("g")
        .selectAll("rect")
        .data(data)
        .join("rect")
        .attr("fill", d => colors[d.value > 0 ? 2 : 0])
        .attr("x", d => x(Math.min(d.value, 0)))
        .attr("y", d => y(d.State))
        .attr("width", d => Math.abs(x(d.value) - x(0)))
        .attr("height", y.bandwidth());

      // VALUE LABELS
      svg.append("g")
        .selectAll("text")
        .data(data)
        .join("text")
        .attr("x", d => x(d.value) + Math.sign(d.value) * 4)
        .attr("y", d => y(d.State) + y.bandwidth() / 2)
        .attr("dy", "0.35em")
        .attr("text-anchor", d => (d.value < 0 ? "end" : "start"))
        .text(d => format(d.value));

      // TOP AXIS
      svg.append("g")
        .attr("transform", `translate(0,${margin.top})`)
        .call(d3.axisTop(x).ticks(width / 80).tickFormat(tickFormat))
        .call(g => g.select(".domain").remove());

      // Y AXIS AT ZERO
      svg.append("g")
        .attr("transform", `translate(${x(0)},0)`)
        .call(d3.axisLeft(y).tickSize(0).tickPadding(6))
        .call(g => g.select(".domain").remove());
    });
  }, [metric, scheme, view]);

  /* ========================= TRUE 3D (Z-AXIS) ========================= */
  useEffect(() => {
    if (view !== "3D") return;

    threeRef.current.innerHTML = "";

    const width = 900;
    const height = 500;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xffffff);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(10, 12, 18);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    threeRef.current.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    const light = new THREE.DirectionalLight(0xffffff, 1);
    light.position.set(10, 15, 10);
    scene.add(light);

    // 🔑 TRUE Z-AXIS
    scene.add(new THREE.AxesHelper(8));

    d3.tsv("/state-population-2010-2019.tsv", d3.autoType).then(states => {
      const data = d3
        .sort(states, d => d[2019] - d[2010])
        .map(d => ({
          State: d.State,
          value:
            metric === "absolute"
              ? d[2019] - d[2010]
              : (d[2019] - d[2010]) / d[2010],
        }));

      const [negColor, posColor] = COLOR_SCHEMES_3D[scheme];

      data.forEach((d, i) => {
        const depth = Math.abs(d.value) * 4 + 0.2;

        const bar = new THREE.Mesh(
          new THREE.BoxGeometry(0.6, 0.6, depth),
          new THREE.MeshStandardMaterial({
            color: d.value > 0 ? posColor : negColor,
          })
        );

        bar.position.set(
          i * 0.7,
          0,
          d.value > 0 ? depth / 2 : -depth / 2
        );

        scene.add(bar);
      });
    });

    const animate = () => {
      requestAnimationFrame(animate);
      renderer.render(scene, camera);
    };
    animate();
  }, [metric, scheme, view]);

  return (
    <div className="bg-white p-6 rounded-lg shadow">
      <h2 className="text-lg font-semibold mb-4">
        Diverging Bar Chart – Population Change
      </h2>

      {/* CONTROLS */}
      <div className="flex gap-6 mb-4 flex-wrap">
        <div>
          <label className="font-semibold mr-2">Metric:</label>
          <button onClick={() => setMetric("absolute")}>Absolute</button>
          <button onClick={() => setMetric("relative")} style={{ marginLeft: 6 }}>
            Relative
          </button>
        </div>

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

export default DivergingBarChart;
