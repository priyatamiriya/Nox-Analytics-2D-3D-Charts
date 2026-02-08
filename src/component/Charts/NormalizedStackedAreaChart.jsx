import React, { useEffect, useRef } from "react";
import * as d3 from "d3";

export default function NormalizedStackedAreaChart() {
  const ref = useRef();

  useEffect(() => {
    d3.csv("/unemployment.csv", d => ({
      date: new Date(d.date),
      industry: d.industry,
      unemployed: +d.unemployed
    })).then(raw => {

      // SAFETY
      const data = raw.filter(d =>
        d.date instanceof Date &&
        !isNaN(d.unemployed)
      );

      const width = 928;
      const height = 500;
      const margin = { top: 20, right: 20, bottom: 30, left: 60 };

      d3.select(ref.current).selectAll("*").remove();

      // ---- STACK (NORMALIZED) ----
      const industries = Array.from(d3.union(data.map(d => d.industry)));

      const series = d3.stack()
        .offset(d3.stackOffsetExpand) // 🔑 normalize to 0–1
        .keys(industries)
        .value(([, D], key) => D.get(key)?.unemployed || 0)
        (
          d3.index(data, d => d.date, d => d.industry)
        );

      // ---- SCALES ----
      const x = d3.scaleUtc()
        .domain(d3.extent(data, d => d.date))
        .range([margin.left, width - margin.right]);

      const y = d3.scaleLinear()
        .domain([0, 1]) // normalized
        .range([height - margin.bottom, margin.top]);

      const color = d3.scaleOrdinal()
        .domain(industries)
        .range(d3.schemeTableau10);

      // ---- AREA ----
      const area = d3.area()
        .x(d => x(d.data[0]))
        .y0(d => y(d[0]))
        .y1(d => y(d[1]));

      // ---- SVG ----
      const svg = d3.select(ref.current)
        .append("svg")
        .attr("width", width)
        .attr("height", height)
        .style("background", "#fff");

      // ---- AREAS ----
      svg.append("g")
        .selectAll("path")
        .data(series)
        .join("path")
        .attr("fill", d => color(d.key))
        .attr("d", area)
        .append("title")
        .text(d => d.key);

      // ---- X AXIS ----
      svg.append("g")
        .attr("transform", `translate(0,${height - margin.bottom})`)
        .call(d3.axisBottom(x).tickSizeOuter(0))
        .call(g => g.select(".domain").remove());

      // ---- Y AXIS (PERCENT) ----
      svg.append("g")
        .attr("transform", `translate(${margin.left},0)`)
        .call(d3.axisLeft(y).ticks(height / 80, "%"))
        .call(g => g.select(".domain").remove())
        .call(g =>
          g.selectAll(".tick line")
            .filter(d => d === 0 || d === 1)
            .clone()
            .attr("x2", width - margin.left - margin.right)
        )
        .call(g =>
          g.append("text")
            .attr("x", -margin.left)
            .attr("y", 12)
            .attr("fill", "currentColor")
            .attr("text-anchor", "start")
            .attr("font-weight", 500)
            .text("↑ Unemployed persons")
        );
    });
  }, []);

  return <div ref={ref}></div>;
}
