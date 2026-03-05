import { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import * as THREE from "three";

const ROWS = 12;
const STEP = 28;
const BANDS = 6;

const THEMES = {
  Light: { bg: "#ffffff", text: "#111", threeBg: 0xffffff },
  Dark: { bg: "#020617", text: "#ffffff", threeBg: 0x020617 }
};

const COLOR_THEMES = {
  Blues: d3.schemeBlues,
  Greens: d3.schemeGreens,
  Reds: d3.schemeReds
};

export default function RealtimeHorizon() {
  const ref2D = useRef(null);
  const ref3D = useRef(null);

  const [view, setView] = useState("2D");
  const [theme, setTheme] = useState("Light");
  const [colorTheme, setColorTheme] = useState("Blues");
  const [speed, setSpeed] = useState(200);

  /* ======================= 2D REALTIME ======================= */
  useEffect(() => {
    if (view !== "2D") return;

    const containerWidth = ref2D.current.parentElement.clientWidth;
    const WIDTH = containerWidth - 40;
    const marginTop = 40;
    const height = ROWS * (STEP + 1) + marginTop;

    const walk = v =>
      Math.max(0, Math.min(1, v + (Math.random() - 0.5) * 0.05));

    const data = Array.from({ length: ROWS }, () => {
      const arr = new Float64Array(WIDTH);
      let v = Math.random();
      for (let i = 0; i < WIDTH; i++) {
        v = walk(v);
        arr[i] = v;
      }
      return arr;
    });

    const colorScale = COLOR_THEMES[colorTheme][Math.max(3, BANDS)];

    d3.select(ref2D.current).selectAll("*").remove();

    const container = d3
      .select(ref2D.current)
      .style("position", "relative")
      .style("background", THEMES[theme].bg);

    const canvas = container
      .selectAll("canvas")
      .data(data)
      .enter()
      .append("canvas")
      .attr("width", WIDTH)
      .attr("height", STEP)
      .style("position", "absolute")
      .style("top", (_, i) => `${i * (STEP + 1) + marginTop}px`)
      .each(function () {
        this.ctx = this.getContext("2d");
      });

    function drawFull(d) {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, WIDTH, STEP);

      for (let x = 0; x < WIDTH; x++) {
        for (let i = 0; i < BANDS; i++) {
          ctx.fillStyle = colorScale[i];
          ctx.fillRect(x, STEP, 1, -d[x] * STEP);
        }
      }
    }

    canvas.each(drawFull);

    const xScale = d3.scaleTime().range([0, WIDTH]);

    const svg = container
      .append("svg")
      .attr("width", WIDTH)
      .attr("height", height)
      .style("position", "relative");

    svg.append("text")
      .attr("x", WIDTH / 2)
      .attr("y", 20)
      .attr("text-anchor", "middle")
      .attr("font-weight", "bold")
      .attr("fill", THEMES[theme].text)
      .text("Realtime Horizon Chart (2D)");

    const gX = svg
      .append("g")
      .attr("transform", `translate(0,${marginTop})`)
      .attr("color", THEMES[theme].text);

    function drawMove(d) {
      const ctx = this.ctx;
      ctx.drawImage(this, 1, 0, WIDTH - 1, STEP, 0, 0, WIDTH - 1, STEP);
      ctx.clearRect(WIDTH - 1, 0, 1, STEP);

      for (let i = 0; i < BANDS; i++) {
        ctx.fillStyle = colorScale[i];
        ctx.fillRect(WIDTH - 1, STEP, 1, -d[d.length - 1] * STEP);
      }
    }

    const timer = d3.interval(() => {
      const now = new Date();

      data.forEach(d => {
        d.copyWithin(0, 1);
        d[d.length - 1] = walk(d[d.length - 1]);
      });

      canvas.each(drawMove);

      xScale.domain([now - speed * WIDTH, now]);

      gX.call(d3.axisTop(xScale).ticks(WIDTH / 100))
        .call(g => g.select(".domain").remove());

    }, speed);

    return () => {
      timer.stop();
      d3.select(ref2D.current).selectAll("*").remove();
    };

  }, [view, theme, colorTheme, speed]);

  /* ======================= 3D REALTIME ======================= */
  useEffect(() => {
    if (view !== "3D") return;

    ref3D.current.innerHTML = "";

    const containerWidth = ref3D.current.parentElement.clientWidth;
    const width = containerWidth - 40;
    const height = 400;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(THEMES[theme].threeBg);

    const camera = new THREE.PerspectiveCamera(45, width / height, 1, 2000);
    camera.position.set(0, 80, 150);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    ref3D.current.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.8));

    const bars = [];

    for (let i = 0; i < 60; i++) {
      const geometry = new THREE.BoxGeometry(2, 10, 4);
      const material = new THREE.MeshStandardMaterial({
        color: COLOR_THEMES[colorTheme][6][i % 6]
      });
      const cube = new THREE.Mesh(geometry, material);
      cube.position.x = i * 3 - 90;
      scene.add(cube);
      bars.push(cube);
    }

    const animate = () => {
      requestAnimationFrame(animate);

      bars.forEach(bar => {
        bar.scale.y = Math.random() * 5 + 1;
      });

      scene.rotation.y += 0.002;
      renderer.render(scene, camera);
    };

    animate();

    return () => renderer.dispose();

  }, [view, theme, colorTheme]);

  return (
    <div className="bg-white p-6 rounded shadow overflow-hidden">

      <h2 style={{
        textAlign: "center",
        fontWeight: 700,
        marginBottom: 16,
        color: THEMES[theme].text
      }}>
        Realtime Horizon Chart – {view}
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

        <select value={colorTheme} onChange={e => setColorTheme(e.target.value)}>
          {Object.keys(COLOR_THEMES).map(c => (
            <option key={c}>{c}</option>
          ))}
        </select>

        <select value={speed} onChange={e => setSpeed(+e.target.value)}>
          <option value={300}>Slow</option>
          <option value={200}>Medium</option>
          <option value={100}>Fast</option>
        </select>
      </div>

      {view === "2D" && <div ref={ref2D} />}
      {view === "3D" && <div ref={ref3D} />}

    </div>
  );
}