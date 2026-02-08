import React, { useEffect, useRef } from "react";
import * as d3 from "d3";

export default function USPopulationNormalized() {
  const ref = useRef();

  useEffect(() => {
    d3.tsv("/population.tsv").then(raw => {

      // ---- YEARS ----
      const years = d3.range(1790, 2000, 10);

      // ---- STATES ----
      const states = raw.map(d => ({
        name: d[""],
        values: years.map(y => +String(d[y]).replace(/,/g, "") || 0)
      }));

      // ---- BUILD TABLE ----
      const data = years.map((y, i) => {
        const row = { date: new Date(Date.UTC(y, 0, 1)) };
        states.forEach(s => (row[s.name] = s.values[i]));
        return row;
      });

      const keys = states.map(d => d.name);

      const width = 928;
      const height = 720;
      const margin = { top: 10, right: 10, bottom: 40, left: 60 };

      d3.select(ref.current).selectAll("*").remove();

      // ---- STACK (NORMALIZED) ----
      const series = d3.stack()
        .keys(keys)
        .offset(d3.stackOffsetExpand)(data);

      // ---- SCALES ----
      const x = d3.scaleUtc()
        .domain(d3.extent(data, d => d.date))
        .range([margin.left, width - margin.right]);

      const y = d3.scaleLinear()
        .domain([0, 1])
        .range([height - margin.bottom, margin.top]);

      const color = d3.scaleOrdinal()
        .domain(keys)
        .range(d3.schemeCategory10);

      // ---- AREA (SMOOTH) ----
      const area = d3.area()
        .curve(d3.curveBasis)
        .x(d => x(d.data.date))
        .y0(d => y(d[0]))
        .y1(d => y(d[1]));

      // ---- SVG ----
      const svg = d3.select(ref.current)
        .append("svg")
        .attr("width", width)
        .attr("height", height)
        .style("background", "#fff");

      // ---- FILLED AREAS ----
      svg.append("g")
        .attr("fill-opacity", 0.8)
        .selectAll("path")
        .data(series)
        .join("path")
        .attr("fill", d => color(d.key))
        .attr("d", area)
        .append("title")
        .text(d => d.key);

      // ---- MIDLINE STROKES (LIKE IMAGE) ----
      const midline = d3.line()
        .curve(d3.curveBasis)
        .x(d => x(d.data.date))
        .y(d => y((d[0] + d[1]) / 2));

      svg.append("g")
        .attr("fill", "none")
        .attr("stroke-width", 0.6)
        .attr("stroke-opacity", 0.7)
        .selectAll("path")
        .data(series)
        .join("path")
        .attr("stroke", d => d3.color(color(d.key)).darker(0.8))
        .attr("d", midline);

      // ---- LABELS INSIDE BANDS ----
      svg.append("g")
        .style("font", "10px sans-serif")
        .style("pointer-events", "none")
        .selectAll("text")
        .data(series)
        .join("text")
        .attr("fill", d => d3.color(color(d.key)).darker(1))
        .attr("x", d => {
          const i = Math.floor(d.length * 0.65);
          return x(d[i].data.date);
        })
        .attr("y", d => {
          const i = Math.floor(d.length * 0.65);
          return y((d[i][0] + d[i][1]) / 2);
        })
        .attr("dy", "0.35em")
        .text(d => d.key);

      // ---- X AXIS ----
      svg.append("g")
        .attr("transform", `translate(0,${height - margin.bottom})`)
        .call(d3.axisBottom(x).ticks(width / 80))
        .call(g => g.select(".domain").remove());

      // ---- Y AXIS ----
      svg.append("g")
        .attr("transform", `translate(${margin.left},0)`)
        .call(d3.axisLeft(y).ticks(10, "%"))
        .call(g => g.select(".domain").remove());
    });
  }, []);

  return <div ref={ref}></div>;
}
