import { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import * as THREE from "three";

const COLOR_SCHEMES = {
  Spectral: d3.schemeSpectral,
  Tableau: d3.schemeTableau10,
  Set2: d3.schemeSet2,
};

const StackedHorizontalBarChart = () => {
  const svgRef = useRef(null);
  const threeRef = useRef(null);

  const [scheme, setScheme] = useState("Spectral");
  const [view, setView] = useState("2D"); // 2D | 3D
  const [rows, setRows] = useState([]);

  /* ---------- LOAD LIVE CSV ---------- */
  useEffect(() => {
    d3.csv("/us-population-state-age.csv", d3.autoType).then(setRows);
  }, []);

  /* ---------- 2D (D3) ---------- */
  useEffect(() => {
    if (view !== "2D" || !rows.length) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const width = 928;
    const marginTop = 40;
    const marginRight = 10;
    const marginBottom = 0;
    const marginLeft = 30;

    const ages = rows.columns.slice(1);

    const data = ages.flatMap(age =>
      rows.map(d => ({
        state: d.name,
        age,
        population: d[age],
      }))
    );

    const series = d3.stack()
      .keys(d3.union(data.map(d => d.age)))
      .value(([, D], key) => D.get(key)?.population || 0)(
        d3.index(data, d => d.state, d => d.age)
      );

    const height = series[0].length * 25 + marginTop + marginBottom;

    const x = d3.scaleLinear()
      .domain([0, d3.max(series, s => d3.max(s, d => d[1]))])
      .nice()
      .range([marginLeft, width - marginRight]);

    const y = d3.scaleBand()
      .domain(
        d3.groupSort(
          data,
          D => -d3.sum(D, d => d.population),
          d => d.state
        )
      )
      .range([marginTop, height - marginBottom])
      .padding(0.08);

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

    svg.append("g")
      .selectAll("g")
      .data(series)
      .join("g")
      .attr("fill", d => color(d.key))
      .selectAll("rect")
      .data(D => D)
      .join("rect")
      .attr("x", d => x(d[0]))
      .attr("y", d => y(d.data[0]))
      .attr("width", d => x(d[1]) - x(d[0]))
      .attr("height", y.bandwidth());

    svg.append("g")
      .attr("transform", `translate(0,${marginTop})`)
      .call(d3.axisTop(x).ticks(width / 100, "s"))
      .call(g => g.select(".domain").remove());

    svg.append("g")
      .attr("transform", `translate(${marginLeft},0)`)
      .call(d3.axisLeft(y).tickSizeOuter(0))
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
    scene.add(new THREE.AxesHelper(8)); // X Y Z

    const ages = rows.columns.slice(1);
    const colors = COLOR_SCHEMES[scheme];

    rows.forEach((row, rowIndex) => {
      let acc = 0;

      const total = ages.reduce((s, k) => s + row[k], 0);

      ages.forEach((age, ageIndex) => {
        const frac = row[age] / total;
        const widthX = frac * 6;      // scale X
        const xCenter = acc + widthX / 2;
        acc += widthX;

        const geom = new THREE.BoxGeometry(widthX, 0.5, 0.6);
        const mat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(colors[ageIndex % colors.length]),
        });

        const bar = new THREE.Mesh(geom, mat);

        // X = stacked value, Y = state index, Z = age depth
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
        Horizontal Stacked Population Chart
      </h2>

      {/* 🔽 CONTROLS */}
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

export default StackedHorizontalBarChart;
