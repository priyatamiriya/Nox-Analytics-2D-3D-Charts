import React, { useEffect, useRef } from "react";
import * as d3 from "d3";

export default function DifferenceChart() {
  const ref = useRef();

  useEffect(() => {
    const parseDate = d3.timeParse("%Y%m%d");

    d3.tsv("/weather.tsv", d => ({
      date: parseDate(d.date),
      value0: +d["San Francisco"], // SF
      value1: +d["New York"]       // NY
    })).then(data => {

      // SAFETY
      data = data.filter(d =>
        d.date instanceof Date &&
        !isNaN(d.value0) &&
        !isNaN(d.value1)
      );

      const width = 928;
      const height = 600;
      const margin = { top: 20, right: 20, bottom: 40, left: 50 };

      d3.select(ref.current).selectAll("*").remove();

      // ---- SCALES ----
      const x = d3.scaleTime()
        .domain(d3.extent(data, d => d.date))
        .range([margin.left, width - margin.right]);

      const y = d3.scaleLinear()
        .domain([
          d3.min(data, d => Math.min(d.value0, d.value1)),
          d3.max(data, d => Math.max(d.value0, d.value1))
        ])
        .nice()
        .range([height - margin.bottom, margin.top]);

      const colors = [
        d3.schemeRdYlBu[3][2], // blue (SF colder)
        d3.schemeRdYlBu[3][0]  // orange (SF warmer)
      ];

      // ---- SVG ----
      const svg = d3.select(ref.current)
        .append("svg")
        .attr("width", width)
        .attr("height", height)
        .style("background", "#fff")
        .style("font", "10px sans-serif");

      // ---- X AXIS ----
      svg.append("g")
        .attr("transform", `translate(0,${height - margin.bottom})`)
        .call(d3.axisBottom(x).ticks(width / 80))
        .call(g => g.select(".domain").remove());

      // ---- Y AXIS + GRID ----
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

      // ---- CLIP PATHS ----
      svg.append("clipPath")
        .attr("id", "above")
        .append("path")
        .attr("d",
          d3.area()
            .curve(d3.curveStep)
            .x(d => x(d.date))
            .y0(0)
            .y1(d => y(d.value1))(data)
        );

      svg.append("clipPath")
        .attr("id", "below")
        .append("path")
        .attr("d",
          d3.area()
            .curve(d3.curveStep)
            .x(d => x(d.date))
            .y0(height)
            .y1(d => y(d.value1))(data)
        );

      // ---- ORANGE AREA (SF warmer) ----
      svg.append("path")
        .datum(data)
        .attr("clip-path", "url(#above)")
        .attr("fill", colors[1])
        .attr("d",
          d3.area()
            .curve(d3.curveStep)
            .x(d => x(d.date))
            .y0(height)
            .y1(d => y(d.value0))
        );

      // ---- BLUE AREA (SF colder) ----
      svg.append("path")
        .datum(data)
        .attr("clip-path", "url(#below)")
        .attr("fill", colors[0])
        .attr("d",
          d3.area()
            .curve(d3.curveStep)
            .x(d => x(d.date))
            .y0(0)
            .y1(d => y(d.value0))
        );

      // ---- BLACK LINE (SF reference) ----
      svg.append("path")
        .datum(data)
        .attr("fill", "none")
        .attr("stroke", "black")
        .attr("stroke-width", 1.5)
        .attr("stroke-linejoin", "round")
        .attr("stroke-linecap", "round")
        .attr("d",
          d3.line()
            .curve(d3.curveStep)
            .x(d => x(d.date))
            .y(d => y(d.value0))
        );
    });
  }, []);

  return <div ref={ref}></div>;
}
