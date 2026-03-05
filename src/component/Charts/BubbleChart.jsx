import React, { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls";

const THEMES = {
  Light: { bg: "#ffffff", text: "#111", threeBg: 0xf8fafc },
  Dark: { bg: "#020617", text: "#ffffff", threeBg: 0x0f172a }
};

const PALETTES = {
  Tableau: d3.schemeTableau10,
  Category10: d3.schemeCategory10,
  Accent: d3.schemeAccent
};

export default function BubbleChart() {
  const ref2D = useRef();
  const ref3D = useRef();

  const [view, setView] = useState("2D");
  const [theme, setTheme] = useState("Light");
  const [palette, setPalette] = useState("Tableau");

  /* ======================= 2D PACK ======================= */
  useEffect(() => {
    if (view !== "2D") return;

    const containerWidth = ref2D.current.parentElement.clientWidth;
    const width = containerWidth - 40;
    const height = width;
    const margin = 2;

    d3.select(ref2D.current).selectAll("*").remove();

    const svg = d3.select(ref2D.current)
      .append("svg")
      .attr("width", width)
      .attr("height", height)
      .style("background", THEMES[theme].bg)
      .style("font", "10px sans-serif")
      .attr("text-anchor", "middle");

    d3.csv("/flare.csv", d3.autoType).then(raw => {

      const data = raw.filter(d => d.value != null);

      const name = d => d.id.split(".").pop();
      const group = d => d.id.split(".")[1];
      const words = d =>
        name(d).split(/(?=[A-Z][a-z])|\s+/g);

      const color = d3.scaleOrdinal(PALETTES[palette]);

      const pack = d3.pack()
        .size([width - margin * 2, height - margin * 2])
        .padding(3);

      const root = pack(
        d3.hierarchy({ children: data })
          .sum(d => d.value)
      );

      const node = svg.append("g")
        .selectAll("g")
        .data(root.leaves())
        .join("g")
        .attr("transform", d => `translate(${d.x},${d.y})`);

      const format = d3.format(",");

      node.append("title")
        .text(d => `${d.data.id}\n${format(d.value)}`);

      node.append("circle")
        .attr("r", d => d.r)
        .attr("fill", d => color(group(d.data)))
        .attr("fill-opacity", 0.75);

      const text = node.append("text")
        .attr("clip-path", d => `circle(${d.r})`)
        .attr("fill", THEMES[theme].text);

      text.selectAll("tspan")
        .data(d => words(d.data))
        .join("tspan")
        .attr("x", 0)
        .attr("y", (d, i, n) =>
          `${i - n.length / 2 + 0.35}em`
        )
        .text(d => d);

      text.append("tspan")
        .attr("x", 0)
        .attr("y", d =>
          `${words(d.data).length / 2 + 0.35}em`
        )
        .attr("fill-opacity", 0.7)
        .text(d => format(d.value));
    });

  }, [view, theme, palette]);

  /* ======================= 3D PACK ======================= */
  useEffect(() => {
    if (view !== "3D") return;

    ref3D.current.innerHTML = "";

    const containerWidth = ref3D.current.parentElement.clientWidth;
    const width = containerWidth - 40;
    const height = 600;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(THEMES[theme].threeBg);

    const camera = new THREE.PerspectiveCamera(45, width / height, 1, 5000);
    camera.position.set(0, 250, 500);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    ref3D.current.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;

    scene.add(new THREE.AmbientLight(0xffffff, 0.9));
    scene.add(new THREE.AxesHelper(300));

    d3.csv("/flare.csv", d3.autoType).then(raw => {

      const data = raw.filter(d => d.value != null);

      const group = d => d.id.split(".")[1];

      const color = d3.scaleOrdinal(PALETTES[palette]);

      const pack = d3.pack()
        .size([400, 400])
        .padding(5);

      const root = pack(
        d3.hierarchy({ children: data })
          .sum(d => d.value)
      );

      root.leaves().forEach(d => {

        const geometry = new THREE.SphereGeometry(d.r / 2, 24, 24);
        const material = new THREE.MeshStandardMaterial({
          color: new THREE.Color(color(group(d.data))),
          transparent: true,
          opacity: 0.85
        });

        const sphere = new THREE.Mesh(geometry, material);

        sphere.position.x = d.x - 200;
        sphere.position.z = d.y - 200;
        sphere.position.y = d.r / 2;

        scene.add(sphere);
      });

      camera.lookAt(0, 0, 0);

      const animate = () => {
        requestAnimationFrame(animate);
        controls.update();
        renderer.render(scene, camera);
      };

      animate();
    });

    return () => renderer.dispose();

  }, [view, theme, palette]);

  return (
    <div className="bg-white p-6 rounded shadow overflow-hidden">

      <h2 style={{
        textAlign: "center",
        fontWeight: 700,
        marginBottom: 16,
        color: THEMES[theme].text
      }}>
        Bubble Pack Chart – {view}
      </h2>

      <div style={{ display: "flex", gap: 20, marginBottom: 12 }}>
        <select value={view} onChange={e => setView(e.target.value)}>
          <option value="2D">2D</option>
          <option value="3D">3D</option>
        </select>

        <select value={theme} onChange={e => setTheme(e.target.value)}>
          {Object.keys(THEMES).map(t => (
            <option key={t}>{t}</option>
          ))}
        </select>

        <select value={palette} onChange={e => setPalette(e.target.value)}>
          {Object.keys(PALETTES).map(p => (
            <option key={p}>{p}</option>
          ))}
        </select>
      </div>

      {view === "2D" && <div ref={ref2D} />}
      {view === "3D" && <div ref={ref3D} />}

    </div>
  );
}