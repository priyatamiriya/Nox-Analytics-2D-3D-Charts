import { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import * as THREE from "three";

const COLOR_SCHEMES = {
  Spectral: d3.schemeSpectral,
  Tableau: d3.schemeTableau10,
  Set2: d3.schemeSet2,
};

// 3D colors (hex)
const COLOR_SCHEMES_3D = {
  Spectral: [
    0x9e0142, 0xd53e4f, 0xf46d43, 0xfdae61,
    0xfee08b, 0xe6f598, 0xabdda4, 0x66c2a5,
    0x3288bd, 0x5e4fa2
  ],
  Tableau: [
    0x4e79a7, 0xf28e2b, 0xe15759, 0x76b7b2,
    0x59a14f, 0xedc948, 0xb07aa1, 0xff9da7,
    0x9c755f, 0xbab0ab
  ],
  Set2: [
    0x66c2a5, 0xfc8d62, 0x8da0cb, 0xe78ac3,
    0xa6d854, 0xffd92f, 0xe5c494, 0xb3b3b3
  ]
};

const StackedBarChart = () => {
  const svgRef = useRef(null);
  const threeRef = useRef(null);

  const [scheme, setScheme] = useState("Spectral");
  const [view, setView] = useState("2D"); // 2D / 3D

  /* ========================= 2D (UNCHANGED) ========================= */
  useEffect(() => {
    if (view !== "2D") return;

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const width = 928;
    const height = 500;
    const margin = { top: 20, right: 10, bottom: 20, left: 40 };

    d3.csv("/us-population-state-age.csv", d3.autoType).then(raw => {
      const ages = raw.columns.slice(1);

      const data = ages.flatMap(age =>
        raw.map(d => ({
          state: d.name,
          age,
          population: d[age],
        }))
      );

      const series = d3.stack()
        .keys(d3.union(data.map(d => d.age)))
        .value(([, D], key) => D.get(key)?.population || 0)
        (
          d3.index(data, d => d.state, d => d.age)
        );

      const x = d3.scaleBand()
        .domain(
          d3.groupSort(
            data,
            D => -d3.sum(D, d => d.population),
            d => d.state
          )
        )
        .range([margin.left, width - margin.right])
        .padding(0.1);

      const y = d3.scaleLinear()
        .domain([0, d3.max(series, s => d3.max(s, d => d[1]))])
        .nice()
        .range([height - margin.bottom, margin.top]);

      const colors =
        scheme === "Spectral"
          ? d3.schemeSpectral[series.length]
          : COLOR_SCHEMES[scheme];

      const color = d3.scaleOrdinal()
        .domain(series.map(d => d.key))
        .range(colors);

      svg
        .attr("viewBox", `0 0 ${width} ${height}`)
        .style("background", "white");

      // Stacked bars
      svg.append("g")
        .selectAll("g")
        .data(series)
        .join("g")
        .attr("fill", d => color(d.key))
        .selectAll("rect")
        .data(D => D.map(d => (d.key = D.key, d)))
        .join("rect")
        .attr("x", d => x(d.data[0]))
        .attr("y", d => y(d[1]))
        .attr("height", d => y(d[0]) - y(d[1]))
        .attr("width", x.bandwidth())
        .append("title")
        .text(d =>
          `${d.data[0]} | ${d.key}\n${d.data[1]
            .get(d.key)
            .population.toLocaleString()}`
        );

      // Axes
      svg.append("g")
        .attr("transform", `translate(0,${height - margin.bottom})`)
        .call(d3.axisBottom(x).tickSizeOuter(0))
        .call(g => g.selectAll(".domain").remove());

      svg.append("g")
        .attr("transform", `translate(${margin.left},0)`)
        .call(d3.axisLeft(y).ticks(null, "s"))
        .call(g => g.selectAll(".domain").remove());
    });
  }, [scheme, view]);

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

    // 🔑 X Y Z AXES
    scene.add(new THREE.AxesHelper(8));

    d3.csv("/us-population-state-age.csv", d3.autoType).then(raw => {
      const ages = raw.columns.slice(1);
      const states = raw.map(d => d.name);

      const colorList = COLOR_SCHEMES_3D[scheme];

      states.forEach((state, i) => {
        let zOffset = 0;

        ages.forEach((age, j) => {
          const value = raw[i][age];
          const depth = value * 0.000002 + 0.05; // scale Z

          const box = new THREE.Mesh(
            new THREE.BoxGeometry(0.6, 0.6, depth),
            new THREE.MeshStandardMaterial({
              color: colorList[j % colorList.length]
            })
          );

          box.position.set(i * 0.8, j * 0.7, zOffset + depth / 2);
          zOffset += depth;

          scene.add(box);
        });
      });
    });

    const animate = () => {
      requestAnimationFrame(animate);
      renderer.render(scene, camera);
    };
    animate();
  }, [scheme, view]);

  return (
    <div className="bg-white p-6 rounded-lg shadow">
      <h2 className="text-lg font-semibold mb-4">
        Stacked Bar Chart – Population by Age
      </h2>

      {/* CONTROLS */}
      <div className="flex gap-6 mb-4">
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

export default StackedBarChart;
