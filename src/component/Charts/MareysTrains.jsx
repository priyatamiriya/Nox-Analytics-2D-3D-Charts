import { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import * as THREE from "three";

/* ---------- SAFE TIME PARSER ---------- */
function parseAnyTime(t) {
  if (!t) return null;
  t = t.toString().trim().toUpperCase();
  if (/AM|PM/.test(t) && !t.includes(" ")) {
    t = t.replace(/(AM|PM)/, " $1");
  }
  return d3.timeParse("%I:%M %p")(t);
}

/* ---------- FILTER ---------- */
function dirMatch(train, dir) {
  if (dir === "all") return true;
  const v = (train.direction || "").toLowerCase();
  if (dir === "north") return v.startsWith("n");
  if (dir === "south") return v.startsWith("s");
  return true;
}

const COLOR_THEMES = {
  Classic: { B: "#c03e1d", L: "#b77409", N: "#222" },
  Cool: { B: "#2563eb", L: "#0ea5e9", N: "#334155" },
  Dark: { B: "#ef4444", L: "#f59e0b", N: "#111" }
};

export default function MareysTrains() {
  const svgRef = useRef();
  const threeRef = useRef();
  const tooltipRef = useRef();

  const [data, setData] = useState(null);
  const [dir, setDir] = useState("all");
  const [view, setView] = useState("2D");
  const [theme, setTheme] = useState("Classic");

  const width = 1100;
  const height = 800;
  const margin = { top: 120, right: 60, bottom: 80, left: 80 };

  /* ================= LOAD DATA ================= */
  useEffect(() => {
    d3.text("/schedule.tsv").then(text => {
      const raw = d3.tsvParse(text);

      const stations = raw.columns
        .filter(c => c.startsWith("stop|"))
        .map(c => {
          const [, name, distance] = c.split("|");
          return { key: c, name, distance: +distance };
        });

      const trains = raw.map(d => ({
        number: d.number,
        type: d.type,
        direction: d.direction || "",
        stops: stations
          .map(s => ({
            station: s,
            time: parseAnyTime(d[s.key])
          }))
          .filter(s => s.time)
      }));

      setData({ trains, stations });
    });
  }, []);

  /* ================= 2D VIEW ================= */
  useEffect(() => {
    if (!data || view !== "2D") return;

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const colors = COLOR_THEMES[theme];

    const filtered = data.trains
      .filter(d => dirMatch(d, dir))
      .filter(d => d.stops.length >= 2);

    const x = d3.scaleLinear()
      .domain(d3.extent(data.stations, d => d.distance))
      .range([margin.left, width - margin.right]);

    const start = new Date(2020, 0, 1, 4, 30);
    const end   = new Date(2020, 0, 2, 1, 30);

    const y = d3.scaleTime()
      .domain([start, end])
      .range([margin.top, height - margin.bottom]);

    const normalizeTime = t => {
      const d = new Date(start);
      d.setHours(t.getHours(), t.getMinutes());
      if (d < start) d.setDate(d.getDate() + 1);
      return d;
    };

    const line = d3.line()
      .x(d => x(d.station.distance))
      .y(d => y(normalizeTime(d.time)));

    svg
      .attr("viewBox", `0 0 ${width} ${height}`)
      .style("background", "#fff")
      .style("font", "10px sans-serif");

    /* ---- TITLE ---- */
    svg.append("text")
      .attr("x", width / 2)
      .attr("y", 50)
      .attr("text-anchor", "middle")
      .attr("font-size", 20)
      .attr("font-weight", 700)
      .text("Marey’s Train Schedule Diagram");

    /* ---- TRAIN LINES ---- */
    svg.append("g")
      .selectAll("path")
      .data(filtered)
      .join("path")
      .attr("fill", "none")
      .attr("stroke", d => colors[d.type] || "#444")
      .attr("stroke-width", d => d.type === "B" ? 2.6 : 1.4)
      .attr("d", d => line(d.stops));

    /* ---- LEGEND ---- */
    const legend = svg.append("g")
      .attr("transform", `translate(${width - 200}, ${margin.top})`);

    Object.entries(colors).forEach(([type, color], i) => {
      const g = legend.append("g")
        .attr("transform", `translate(0, ${i * 25})`);

      g.append("line")
        .attr("x1", 0)
        .attr("x2", 25)
        .attr("y1", 10)
        .attr("y2", 10)
        .attr("stroke", color)
        .attr("stroke-width", 3);

      g.append("text")
        .attr("x", 35)
        .attr("y", 14)
        .text(
          type === "B" ? "Bullet Train" :
          type === "L" ? "Local Train" :
          "Normal Train"
        );
    });

  }, [data, dir, theme, view]);

  /* ================= TRUE 3D VIEW ================= */
  useEffect(() => {
    if (!data || view !== "3D") return;

    threeRef.current.innerHTML = "";

    const colors = COLOR_THEMES[theme];

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xffffff);

    const camera = new THREE.PerspectiveCamera(45, width / height, 1, 2000);
    camera.position.set(0, 200, 600);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    threeRef.current.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.8));
    const light = new THREE.DirectionalLight(0xffffff, 0.6);
    light.position.set(100, 200, 100);
    scene.add(light);

    /* ---- TRUE XYZ AXIS ---- */
    scene.add(new THREE.AxesHelper(200));

    const filtered = data.trains
      .filter(d => dirMatch(d, dir))
      .filter(d => d.stops.length >= 2);

    filtered.forEach(train => {
      const zDepth = train.direction.startsWith("n") ? 40 : -40;

      const points = train.stops.map(s => {
        const d = new Date(2020,0,1);
        d.setHours(s.time.getHours(), s.time.getMinutes());
        return new THREE.Vector3(
          s.station.distance,
          d.getHours()*10 + d.getMinutes()/6,
          zDepth
        );
      });

      const geometry = new THREE.BufferGeometry().setFromPoints(points);
      const material = new THREE.LineBasicMaterial({
        color: colors[train.type] || "#444"
      });

      const line = new THREE.Line(geometry, material);
      scene.add(line);
    });

    const animate = () => {
      requestAnimationFrame(animate);
      renderer.render(scene, camera);
    };
    animate();

  }, [data, dir, theme, view]);

  /* ================= UI ================= */
  return (
    <div style={{ position: "relative" }}>

      <div style={{
        position: "absolute",
        top: 16,
        left: 16,
        zIndex: 10,
        background: "#fff",
        padding: 10,
        borderRadius: 6,
        boxShadow: "0 2px 6px rgba(0,0,0,.2)",
        display: "flex",
        gap: 10
      }}>
        <select value={dir} onChange={e => setDir(e.target.value)}>
          <option value="all">All Directions</option>
          <option value="north">Northbound</option>
          <option value="south">Southbound</option>
        </select>

        <select value={theme} onChange={e => setTheme(e.target.value)}>
          {Object.keys(COLOR_THEMES).map(t =>
            <option key={t}>{t}</option>
          )}
        </select>

        <select value={view} onChange={e => setView(e.target.value)}>
          <option value="2D">2D</option>
          <option value="3D">3D</option>
        </select>
      </div>

      {view === "2D" && <svg ref={svgRef} />}
      {view === "3D" && (
        <>
          <h3 style={{ textAlign: "center", marginTop: 20 }}>
            Marey’s Train Schedule – 3D View (Z = Direction Depth)
          </h3>
          <div ref={threeRef} />
        </>
      )}
    </div>
  );
}
