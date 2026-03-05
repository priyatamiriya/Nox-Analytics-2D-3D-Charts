import React, { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import * as THREE from "three";

const THEMES = {
  Light: { bg: "#ffffff", text: "#111", threeBg: 0xffffff },
  Dark: { bg: "#020617", text: "#ffffff", threeBg: 0x020617 }
};

const COLOR_THEMES = {
  Blue: "steelblue",
  Red: "#ef4444",
  Green: "#22c55e",
  Purple: "#8b5cf6"
};

export default function PercentChangeLineChart() {

  const ref2D = useRef(null);
  const ref3D = useRef(null);

  const [view,setView] = useState("2D");
  const [theme,setTheme] = useState("Light");
  const [color,setColor] = useState("Blue");

  const BASIS = 153.65;

  /* ======================= 2D ======================= */

  useEffect(()=>{

    if(view !== "2D") return;

    const width = 900;
    const height = 550;
    const margin = { top:80, right:30, bottom:30, left:60 };

    d3.select(ref2D.current).selectAll("*").remove();

    d3.csv(
      "https://raw.githubusercontent.com/plotly/datasets/master/finance-charts-apple.csv",
      d=>{
        const close = +d["AAPL.Close"];
        const date = new Date(d.Date);
        if(!date || isNaN(close) || close<=0) return null;
        return {date,close};
      }
    ).then(raw=>{

      const data = raw.filter(Boolean);

      const x = d3.scaleTime()
        .domain(d3.extent(data,d=>d.date))
        .range([margin.left,width-margin.right]);

      const y = d3.scaleLog()
        .domain([
          d3.min(data,d=>d.close/BASIS)*0.95,
          d3.max(data,d=>d.close/BASIS)*1.05
        ])
        .range([height-margin.bottom,margin.top]);

      const formatPct = d =>
        d===1 ? "0%" :
        `${d>1?"+":""}${Math.round((d-1)*100)}%`;

      const svg = d3.select(ref2D.current)
        .append("svg")
        .attr("width",width)
        .attr("height",height)
        .style("background",THEMES[theme].bg);

      /* TITLE */
      svg.append("text")
        .attr("x",width/2)
        .attr("y",30)
        .attr("text-anchor","middle")
        .attr("font-size",18)
        .attr("font-weight","bold")
        .attr("fill",THEMES[theme].text)
        .text("Apple Stock Percent Change");

      /* X AXIS */
      svg.append("g")
        .attr("transform",`translate(0,${y(1)})`)
        .call(d3.axisBottom(x))
        .attr("color",THEMES[theme].text);

      /* Y AXIS */
      svg.append("g")
        .attr("transform",`translate(${margin.left},0)`)
        .call(
          d3.axisLeft(y)
          .tickFormat(formatPct)
        )
        .attr("color",THEMES[theme].text);

      const line = d3.line()
        .x(d=>x(d.date))
        .y(d=>y(d.close/BASIS));

      svg.append("path")
        .datum(data)
        .attr("fill","none")
        .attr("stroke",COLOR_THEMES[color])
        .attr("stroke-width",2)
        .attr("d",line);

    });

  },[view,theme,color]);



  /* ======================= 3D ======================= */

  useEffect(()=>{

    if(view !== "3D") return;

    ref3D.current.innerHTML = "";

    const width = 900;
    const height = 500;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(THEMES[theme].threeBg);

    const camera = new THREE.PerspectiveCamera(45,width/height,1,5000);
    camera.position.set(0,120,300);

    const renderer = new THREE.WebGLRenderer({antialias:true});
    renderer.setSize(width,height);
    ref3D.current.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff,0.9));

    const axes = new THREE.AxesHelper(200);
    scene.add(axes);

    d3.csv(
      "https://raw.githubusercontent.com/plotly/datasets/master/finance-charts-apple.csv",
      d=>{
        const close = +d["AAPL.Close"];
        const date = new Date(d.Date);
        if(!date || isNaN(close)) return null;
        return {date,close};
      }
    ).then(raw=>{

      const data = raw.filter(Boolean);

      const xScale = d3.scaleLinear()
        .domain(d3.extent(data,d=>d.date.getTime()))
        .range([-120,120]);

      const yScale = d3.scaleLinear()
        .domain(d3.extent(data,d=>d.close/BASIS))
        .range([-60,60]);

      data.forEach(d=>{

        const geometry = new THREE.SphereGeometry(2.5,16,16);
        const material = new THREE.MeshBasicMaterial({
          color:COLOR_THEMES[color]
        });

        const sphere = new THREE.Mesh(geometry,material);

        sphere.position.x = xScale(d.date.getTime());
        sphere.position.y = yScale(d.close/BASIS);

        scene.add(sphere);

      });

      camera.lookAt(0,0,0);

      const animate = ()=>{
        requestAnimationFrame(animate);
        renderer.render(scene,camera);
      };

      animate();

    });

  },[view,theme,color]);


  return(

    <div>

      {/* CONTROLS ABOVE CHART */}

      <div style={{display:"flex",gap:20,marginBottom:10}}>

        <div>
          View :
          <select value={view} onChange={e=>setView(e.target.value)}>
            <option value="2D">2D</option>
            <option value="3D">3D</option>
          </select>
        </div>

        <div>
          Theme :
          <select value={theme} onChange={e=>setTheme(e.target.value)}>
            {Object.keys(THEMES).map(t=>(
              <option key={t}>{t}</option>
            ))}
          </select>
        </div>

        <div>
          Color :
          <select value={color} onChange={e=>setColor(e.target.value)}>
            {Object.keys(COLOR_THEMES).map(c=>(
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>

      </div>

      {view==="2D" && <div ref={ref2D}/>}
      {view==="3D" && <div ref={ref3D}/>}

    </div>

  );

}