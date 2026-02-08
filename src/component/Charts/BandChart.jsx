import React, { useEffect, useRef } from "react";
import * as d3 from "d3";

export default function BandChart() {
  const ref = useRef();

  useEffect(() => {
    d3.csv("/temp.csv", d => ({
      date: new Date(d.date),
      low: +d.low,
      high: +d.high
    })).then(data => {

      // SAFETY
      data = data.filter(d =>
        d.date instanceof Date &&
        !isNaN(d.low) &&
        !isNaN(d.high)
      );

      const width = 928;
      const height = 600;
      const margin = { top: 20, right: 30, bottom: 40, left: 50 };

      d3.select(ref.current).selectAll("*").remove();

      // ---- SCALES ----
      const x = d3.scaleUtc()
        .domain(d3.extent(data, d => d.date))
        .range([margin.left, width - margin.right]);

      const y = d3.scaleLinear()
        .domain([
          d3.min(data, d => d.low),
          d3.max(data, d => d.high)
        ])
        .nice()
        .range([height - margin.bottom, margin.top]);

      // ---- AREA (BAND) ----
      const area = d3.area()
        .curve(d3.curveStep)
        .x(d => x(d.date))
        .y0(d => y(d.low))
        .y1(d => y(d.high));

      // ---- SVG ----
      const svg = d3.select(ref.current)
        .append("svg")
        .attr("width", width)
        .attr("height", height)
        .style("background", "#fff");

      // ---- BAND AREA ----
      svg.append("path")
        .datum(data)
        .attr("fill", "steelblue")
        .attr("opacity", 0.85)
        .attr("d", area);

      // ---- X AXIS ----
      svg.append("g")
        .attr("transform", `translate(0,${height - margin.bottom})`)
        .call(d3.axisBottom(x).ticks(width / 80))
        .call(g => g.select(".domain").remove());

      // ---- Y AXIS + GRID + LABEL ----
      svg.append("g")
        .attr("transform", `translate(${margin.left},0)`)
        .call(d3.axisLeft(y))
        .call(g => g.select(".domain").remove())
        .call(g =>
          g.selectAll(".tick line")
            .clone()
            .attr("x2", width - margin.left - margin.right)
            .attr("stroke-opacity", 0.1)
        )
        .call(g =>
          g.append("text")
            .attr("x", -margin.left)
            .attr("y", 12)
            .attr("fill", "currentColor")
            .attr("text-anchor", "start")
            .text("↑ Temperature (°F)")
        );
    });
  }, []);

  return <div ref={ref}></div>;
}
