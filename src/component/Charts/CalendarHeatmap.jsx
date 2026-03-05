import React, { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import * as THREE from "three";

/* ================= THEMES ================= */
const THEMES = {
  Light: { bg: "#ffffff", text: "#111", threeBg: 0xffffff },
  Dark: { bg: "#020617", text: "#ffffff", threeBg: 0x020617 }
};

/* ================= COLORS ================= */
const COLOR_THEMES = {
  YlOrRd: d3.interpolateYlOrRd,
  Viridis: d3.interpolateViridis,
  Turbo: d3.interpolateTurbo
};

export default function CalendarHeatmap() {

  const ref2D = useRef(null);
  const ref3D = useRef(null);

  const [view,setView] = useState("2D");
  const [theme,setTheme] = useState("Light");
  const [color,setColor] = useState("YlOrRd");

  /* ======================= 2D HEATMAP ======================= */

  useEffect(()=>{

    if(view !== "2D") return;

    d3.select(ref2D.current).selectAll("*").remove();

    d3.csv(
      "https://raw.githubusercontent.com/vega/vega-datasets/master/data/seattle-weather.csv",
      d=>{
        const date = new Date(d.date);
        const value = +d.temp_max;
        if(!date || isNaN(value)) return null;
        return {date,value};
      }
    ).then(raw=>{

      const data = raw.filter(Boolean);

      const width = 960;
      const cellSize = 17;
      const height = cellSize*8;
      const marginTop = 60;
      const marginLeft = 40;

      const years = d3.groups(data,d=>d.date.getFullYear());

      const colorScale = d3.scaleSequential()
        .domain(d3.extent(data,d=>d.value))
        .interpolator(COLOR_THEMES[color]);

      const svg = d3.select(ref2D.current)
        .append("svg")
        .attr("width",width)
        .attr("height",years.length*height + marginTop)
        .style("background",THEMES[theme].bg);

      /* TITLE */
      svg.append("text")
        .attr("x",width/2)
        .attr("y",30)
        .attr("text-anchor","middle")
        .attr("font-size",18)
        .attr("font-weight","bold")
        .attr("fill",THEMES[theme].text)
        .text("Calendar Heatmap – Seattle Weather");

      const formatDay = d => "SMTWTFS"[d.getDay()];
      const formatWeek = d3.timeFormat("%U");

      const yearGroup = svg.append("g")
        .selectAll("g")
        .data(years)
        .join("g")
        .attr(
          "transform",
          (d,i)=>`translate(${marginLeft},${marginTop + i*height})`
        );

      yearGroup.append("text")
        .attr("x",-5)
        .attr("y",-5)
        .attr("text-anchor","end")
        .attr("font-weight","bold")
        .attr("fill",THEMES[theme].text)
        .text(d=>d[0]);

      yearGroup.append("g")
        .selectAll("text")
        .data(d3.range(7))
        .join("text")
        .attr("x",-10)
        .attr("y",d=>(d+0.5)*cellSize)
        .attr("dy","0.35em")
        .attr("text-anchor","end")
        .attr("fill",THEMES[theme].text)
        .text(d=>formatDay(new Date(2023,0,d)));

      yearGroup.append("g")
        .selectAll("rect")
        .data(d=>d[1])
        .join("rect")
        .attr("width",cellSize-1)
        .attr("height",cellSize-1)
        .attr("x",d=>formatWeek(d.date)*cellSize)
        .attr("y",d=>d.date.getDay()*cellSize)
        .attr("fill",d=>colorScale(d.value))
        .append("title")
        .text(d=>`${d3.timeFormat("%Y-%m-%d")(d.date)}  ${d.value}`);

    });

  },[view,theme,color]);


  /* ======================= 3D HEATMAP ======================= */

  useEffect(()=>{

    if(view !== "3D") return;

    ref3D.current.innerHTML="";

    const width=900;
    const height=500;

    const scene=new THREE.Scene();
    scene.background=new THREE.Color(THEMES[theme].threeBg);

    const camera=new THREE.PerspectiveCamera(45,width/height,1,5000);
    camera.position.set(0,120,300);

    const renderer=new THREE.WebGLRenderer({antialias:true});
    renderer.setSize(width,height);
    ref3D.current.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff,0.9));
    scene.add(new THREE.AxesHelper(200));

    d3.csv(
      "https://raw.githubusercontent.com/vega/vega-datasets/master/data/seattle-weather.csv",
      d=>{
        const date=new Date(d.date);
        const value=+d.temp_max;
        if(!date || isNaN(value)) return null;
        return {date,value};
      }
    ).then(raw=>{

      const data=raw.filter(Boolean);

      const xScale=d3.scaleLinear()
        .domain([0,52])
        .range([-120,120]);

      const yScale=d3.scaleLinear()
        .domain([0,6])
        .range([-60,60]);

      const zScale=d3.scaleLinear()
        .domain(d3.extent(data,d=>d.value))
        .range([0,40]);

      data.forEach(d=>{

        const week=+d3.timeFormat("%U")(d.date);
        const day=d.date.getDay();

        const geometry=new THREE.BoxGeometry(4,4,zScale(d.value));

        const material=new THREE.MeshBasicMaterial({
          color:d3.interpolateYlOrRd(d.value/40)
        });

        const cube=new THREE.Mesh(geometry,material);

        cube.position.x=xScale(week);
        cube.position.y=yScale(day);
        cube.position.z=zScale(d.value)/2;

        scene.add(cube);

      });

      camera.lookAt(0,0,0);

      const animate=()=>{
        requestAnimationFrame(animate);
        renderer.render(scene,camera);
      };

      animate();

    });

  },[view,theme,color]);


  return(

    <div style={{margin:40}}>

      <h2>Calendar Heatmap</h2>

      <div style={{display:"flex",gap:20,marginBottom:20}}>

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