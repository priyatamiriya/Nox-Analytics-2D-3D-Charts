import React, { useEffect, useRef } from "react";
import * as d3 from "d3";

export default function RidgelinePlot() {
  const ref = useRef();

  useEffect(() => {
    const parse = d3.timeParse("%Y-%m-%dT%H:%M:%S");

    d3.csv("/traffic.csv", d => ({
      date: parse(d.date.replace("Z", "")), // ✅ globe fix
      name: d.name,
      value: +d.value
    })).then(traffic => {

      // ---- SAFETY FILTER ----
      traffic = traffic.filter(
        d => d.date instanceof Date && !isNaN(d.value)
      );

      // ---- SERIES PREP ----
      const dates = Array.from(
        d3.group(traffic, d => +d.date).keys()
      ).sort(d3.ascending);

      const series = d3.groups(traffic, d => d.name).map(
        ([name, values]) => {
          const map = new Map(values.map(d => [+d.date, d.value]));
          return { name, values: dates.map(d => map.get(d)) };
        }
      );

      // ---- DIMENSIONS ----
      const overlap = 9;
      const width = 928;
      const height = series.length * 14;
      const margin = { top: 40, right: 20, bottom: 10, left: 140 };

      d3.select(ref.current).selectAll("*").remove();

      // ---- SCALES ----
      const x = d3.scaleTime()
        .domain(d3.extent(dates))
        .range([margin.left, width - margin.right]);

      const y = d3.scalePoint()
        .domain(series.map(d => d.name))
        .range([margin.top, height - margin.bottom]);

      const z = d3.scaleLinear()
        .domain([0, d3.max(series, d => d3.max(d.values))])
        .nice()
        .range([0, -overlap * y.step()]);

      // ---- AREA ----
      const area = d3.area()
        .curve(d3.curveBasis)
        .defined(d => !isNaN(d))
        .x((d, i) => x(dates[i]))
        .y0(0)
        .y1(d => z(d));

      const line = area.lineY1();

      // ---- SVG ----
      const svg = d3.select(ref.current)
        .append("svg")
        .attr("width", width)
        .attr("height", height)
        .style("background", "#ffffff");

      // ---- TOP X AXIS ONLY ----
      svg.append("g")
        .attr("transform", `translate(0,${margin.top - 10})`)
        .call(d3.axisTop(x).ticks(width / 90))
        .call(g => g.select(".domain").remove());

      // ---- LEFT LABELS ----
      svg.append("g")
        .attr("transform", `translate(${margin.left},0)`)
        .call(d3.axisLeft(y).tickSize(0).tickPadding(6))
        .call(g => g.select(".domain").remove());

      // ---- RIDGES ----
      const g = svg.append("g")
        .selectAll("g")
        .data(series)
        .join("g")
        .attr("transform", d => `translate(0,${y(d.name)})`);

      g.append("path")
        .attr("fill", "#c7d7e6")
        .attr("d", d => area(d.values));

      g.append("path")
        .attr("fill", "none")
        .attr("stroke", "#3b5b7a")
        .attr("stroke-width", 1)
        .attr("d", d => line(d.values));
    });

  }, []);

  return <div ref={ref}></div>;
}
