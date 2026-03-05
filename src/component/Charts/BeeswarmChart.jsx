import React, { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

const THEMES = {
  Light: { bg: "#ffffff", text: "#111", threeBg: 0xf8fafc },
  Dark: { bg: "#020617", text: "#ffffff", threeBg: 0x0f172a }
};

const COLORS = {
  Black: "#222",
  Blue: "#2563eb",
  Red: "#dc2626",
  Green: "#16a34a"
};

export default function BeeswarmChart() {

  const ref2D = useRef(null);
  const ref3D = useRef(null);

  const [view,setView] = useState("2D");
  const [theme,setTheme] = useState("Light");
  const [color,setColor] = useState("Black");

  const radius = 4;
  const padding = 2;

  /* ======================= 2D BEESWARM ======================= */

  useEffect(()=>{

    if(view !== "2D") return;

    const width = 900;
    const height = 200;

    const margin = { top:20, right:20, bottom:30, left:20 };

    d3.select(ref2D.current).selectAll("*").remove();

    fetch("https://dummyjson.com/products?limit=100")
    .then(res=>res.json())
    .then(json=>{

      const data = json.products.map(d=>({
        name:d.title,
        value:d.price
      }));

      const x = d3.scaleLinear()
        .domain(d3.extent(data,d=>d.value))
        .nice()
        .range([margin.left,width-margin.right]);

      const svg = d3.select(ref2D.current)
        .append("svg")
        .attr("width",width)
        .attr("height",height)
        .style("background",THEMES[theme].bg);

      svg.append("g")
        .attr("transform",`translate(0,${height-margin.bottom})`)
        .call(d3.axisBottom(x))
        .attr("color",THEMES[theme].text);

      const nodes = dodge(
        data.map(d=>({...d,x:x(d.value)})),
        radius*2 + padding
      );

      svg.append("g")
        .selectAll("circle")
        .data(nodes)
        .join("circle")
        .attr("cx",d=>d.x)
        .attr("cy",d=>height-margin.bottom-radius-d.y)
        .attr("r",radius)
        .attr("fill",COLORS[color])
        .append("title")
        .text(d=>`${d.name} : ${d.value}`);

    });

  },[view,theme,color]);


  /* ======================= 3D BEESWARM ======================= */

  useEffect(()=>{

    if(view !== "3D") return;

    ref3D.current.innerHTML="";

    const width = 900;
    const height = 500;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(THEMES[theme].threeBg);

    const camera = new THREE.PerspectiveCamera(45,width/height,1,5000);
    camera.position.set(0,120,300);

    const renderer = new THREE.WebGLRenderer({antialias:true});
    renderer.setSize(width,height);
    ref3D.current.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera,renderer.domElement);
    controls.enableDamping = true;

    scene.add(new THREE.AmbientLight(0xffffff,1));
    scene.add(new THREE.AxesHelper(200));

    fetch("https://dummyjson.com/products?limit=100")
    .then(res=>res.json())
    .then(json=>{

      const data = json.products.map(d=>({
        name:d.title,
        value:d.price
      }));

      const xScale = d3.scaleLinear()
        .domain(d3.extent(data,d=>d.value))
        .range([-120,120]);

      const nodes = dodge(
        data.map(d=>({...d,x:xScale(d.value)})),
        radius*2 + padding
      );

      nodes.forEach(d=>{

        const geometry = new THREE.SphereGeometry(3,16,16);

        const material = new THREE.MeshStandardMaterial({
          color:COLORS[color]
        });

        const sphere = new THREE.Mesh(geometry,material);

        sphere.position.set(d.x,d.y*2,0);

        scene.add(sphere);

      });

      camera.lookAt(0,0,0);

      const animate = ()=>{
        requestAnimationFrame(animate);
        controls.update();
        renderer.render(scene,camera);
      };

      animate();

    });

    return ()=>{
      renderer.dispose();
      ref3D.current.innerHTML="";
    };

  },[view,theme,color]);


  return(

    <div className="bg-white p-6 rounded shadow overflow-hidden">

      <h2 style={{
        textAlign:"center",
        fontWeight:700,
        marginBottom:16,
        color:THEMES[theme].text
      }}>
        Beeswarm Chart – {view}
      </h2>

      <div style={{display:"flex",gap:20,marginBottom:12}}>

        <select value={view} onChange={e=>setView(e.target.value)}>
          <option value="2D">2D</option>
          <option value="3D">3D</option>
        </select>

        <select value={theme} onChange={e=>setTheme(e.target.value)}>
          {Object.keys(THEMES).map(t=>(
            <option key={t}>{t}</option>
          ))}
        </select>

        <select value={color} onChange={e=>setColor(e.target.value)}>
          {Object.keys(COLORS).map(c=>(
            <option key={c}>{c}</option>
          ))}
        </select>

      </div>

      {view==="2D" && <div ref={ref2D}/>}
      {view==="3D" && <div ref={ref3D}/>}

    </div>

  );

}


/* ======================= DODGE FUNCTION ======================= */

function dodge(data,spacing){

  const radius2 = spacing**2;

  const circles = data
    .map(d=>({...d,y:0}))
    .sort((a,b)=>a.x-b.x);

  const queue=[];

  function intersects(x,y){

    for(const p of queue){

      const dx=p.x-x;
      const dy=p.y-y;

      if(dx*dx + dy*dy < radius2) return true;

    }

    return false;
  }

  for(const c of circles){

    let y=0;

    if(intersects(c.x,y)){

      for(const p of queue){

        const dy=Math.sqrt(radius2-(p.x-c.x)**2);
        const y1=p.y+dy;

        if(!intersects(c.x,y1)){
          y=y1;
          break;
        }

      }

    }

    c.y=y;

    queue.push(c);

  }

  return circles;

}