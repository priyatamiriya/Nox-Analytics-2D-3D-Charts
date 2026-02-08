import React, { useEffect, useRef, useState } from "react";
import * as d3 from "d3";

export default function NZTouristsChart() {
  const ref = useRef();
  const [scaleType, setScaleType] = useState("linear");

  useEffect(() => {
    d3.csv("/nz-tourists@1.csv", d => ({
      date: new Date(d.date),
      value: +d.value
    })).then(data => {

      // safety
      data = data.filter(d => !isNaN(d.date) && d.value > 0);

      const width = 928;
      const height = 500;
      const margin = { top: 20, right: 30, bottom: 40, left: 55 };

      d3.select(ref.current).selectAll("*").remove();

      const x = d3.scaleTime()
        .domain(d3.extent(data, d => d.date))
        .range([margin.left, width - margin.right]);

      const yLinear = d3.scaleLinear()
        .domain([0, d3.max(data, d => d.value)])
        .nice()
        .range([height - margin.bottom, margin.top]);

      const yLog = d3.scaleLog()
        .domain([
          d3.min(data, d => d.value),
          d3.max(data, d => d.value)
        ])
        .range([height - margin.bottom, margin.top]);

      const y = scaleType === "linear" ? yLinear : yLog;

      const svg = d3.select(ref.current)
        .append("svg")
        .attr("width", width)
        .attr("height", height)
        .style("background", "#fff"); 

      // X axis
      svg.append("g")
        .attr("transform", `translate(0,${height - margin.bottom})`)
        .call(d3.axisBottom(x))
        .call(g => g.select(".domain").remove());

      // Y axis
      svg.append("g")
        .attr("transform", `translate(${margin.left},0)`)
        .call(
          d3.axisLeft(y)
            .ticks(height / 80)
            .tickFormat(scaleType === "log" ? d3.format(",") : null)
        )
        .call(g => g.select(".domain").remove())
        .call(g =>
          g.selectAll(".tick line")
            .clone()
            .attr("stroke-opacity", 0.2)
            .attr("x2", width - margin.left - margin.right)
        );

      // Y label
      svg.append("text")
        .attr("x", -margin.left)
        .attr("y", 14)
        .attr("fill", "currentColor")
        .attr("text-anchor", "start")
        .text("↑ Visitors per month");

      // Line
      svg.append("path")
        .datum(data)
        .attr("fill", "none")
        .attr("stroke", "steelblue")
        .attr("stroke-width", 1.8)
        .attr("stroke-linejoin", "round")
        .attr("stroke-linecap", "round")
        .attr("d",
          d3.line()
            .x(d => x(d.date))
            .y(d => y(d.value))
        );
    });
  }, [scaleType]);

 return (
  <div>
    <div
      style={{
        marginBottom: 12,
        background: "#ffffff",
        padding: "8px 12px",
        borderRadius: 6,
        boxShadow: "0 1px 4px rgba(0,0,0,0.08)",
        display: "inline-flex",
        gap: "16px",
        alignItems: "center"
      }}
    >
      <label style={{ cursor: "pointer" }}>
        <input
          type="radio"
          value="linear"
          checked={scaleType === "linear"}
          onChange={() => setScaleType("linear")}
          style={{ marginRight: 6 }}
        />
        Linear scale
      </label>

      <label style={{ cursor: "pointer" }}>
        <input
          type="radio"
          value="log"
          checked={scaleType === "log"}
          onChange={() => setScaleType("log")}
          style={{ marginRight: 6 }}
        />
        Log scale
      </label>
    </div>

    <div ref={ref}></div>
  </div>
);

}
