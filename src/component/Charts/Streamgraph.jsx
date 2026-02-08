import React, { useEffect, useRef } from "react";
import * as d3 from "d3";

export default function Streamgraph() {
  const ref = useRef();

  useEffect(() => {
    d3.csv("/unemployment.csv", d => ({
      date: new Date(d.date),
      industry: d.industry,
      unemployed: +d.unemployed
    })).then(raw => {

      // ---- SAFETY ----
      const data = raw.filter(d =>
        d.date instanceof Date &&
        !isNaN(d.unemployed)
      );

      const width = 928;
      const height = 500;
      const margin = { top: 10, right: 10, bottom: 30, left: 60 };

      d3.select(ref.current).selectAll("*").remove();

      // ---- STACK (STREAMGRAPH) ----
      const industries = Array.from(d3.union(data.map(d => d.industry)));

      const series = d3.stack()
        .keys(industries)
        .value(([, D], key) => D.get(key)?.unemployed || 0)
        .offset(d3.stackOffsetWiggle)          // 🔑 streamgraph
        .order(d3.stackOrderInsideOut)         // 🔑 visual balance
        (
          d3.index(data, d => d.date, d => d.industry)
        );

      // ---- SCALES ----
      const x = d3.scaleUtc()
        .domain(d3.extent(data, d => d.date))
        .range([margin.left, width - margin.right]);

      const y = d3.scaleLinear()
        .domain(d3.extent(series.flat(2)))
        .nice()
        .range([height - margin.bottom, margin.top]);

      const color = d3.scaleOrdinal()
        .domain(industries)
        .range(d3.schemeTableau10);

      // ---- AREA ----
      const area = d3.area()
        .curve(d3.curveBasis)
        .x(d => x(d.data[0]))
        .y0(d => y(d[0]))
        .y1(d => y(d[1]));

      // ---- SVG ----
      const svg = d3.select(ref.current)
        .append("svg")
        .attr("width", width)
        .attr("height", height)
        .style("background", "#fff");

      // ---- Y AXIS ----
      svg.append("g")
        .attr("transform", `translate(${margin.left},0)`)
        .call(
          d3.axisLeft(y)
            .ticks(height / 80)
            .tickFormat(d => Math.abs(d).toLocaleString("en-US"))
        )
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
            .text("↑ Unemployed persons")
        );

      // ---- X AXIS ----
      svg.append("g")
        .attr("transform", `translate(0,${height - margin.bottom})`)
        .call(d3.axisBottom(x).tickSizeOuter(0))
        .call(g => g.select(".domain").remove());

      // ---- STREAM AREAS ----
      svg.append("g")
        .selectAll("path")
        .data(series)
        .join("path")
        .attr("fill", d => color(d.key))
        .attr("d", area)
        .append("title")
        .text(d => d.key);
    });
  }, []);

  return <div ref={ref}></div>;
}
