import React, { useEffect, useRef } from "react";
import * as d3 from "d3";

export default function Scatterplot() {
  const ref = useRef();

  useEffect(() => {
    d3.csv("/mtcars.csv", d => ({
      name: d.name,
      mpg: +d.mpg,
      hp: +d.hp
    })).then(raw => {

      // 🔒 HARD SAFETY (prevents ALL NaN / negative errors)
      const cars = raw.filter(
        d =>
          d.name &&
          !isNaN(d.mpg) &&
          !isNaN(d.hp) &&
          d.mpg > 0 &&
          d.hp > 0
      );

      const width = 928;
      const height = 600;
      const margin = { top: 25, right: 20, bottom: 40, left: 50 };

      d3.select(ref.current).selectAll("*").remove();

      // ---- SCALES ----
      const x = d3.scaleLinear()
        .domain(d3.extent(cars, d => d.mpg))
        .nice()
        .range([margin.left, width - margin.right]);

      const y = d3.scaleLinear()
        .domain(d3.extent(cars, d => d.hp))
        .nice()
        .range([height - margin.bottom, margin.top]);

      // ---- SVG ----
      const svg = d3.select(ref.current)
        .append("svg")
        .attr("width", width)
        .attr("height", height)
        .style("background", "#fff")
        .style("font", "10px sans-serif");

      // ---- GRID ----
      svg.append("g")
        .attr("stroke", "currentColor")
        .attr("stroke-opacity", 0.1)
        .call(g => g.append("g")
          .selectAll("line")
          .data(x.ticks())
          .join("line")
          .attr("x1", d => x(d))
          .attr("x2", d => x(d))
          .attr("y1", margin.top)
          .attr("y2", height - margin.bottom))
        .call(g => g.append("g")
          .selectAll("line")
          .data(y.ticks())
          .join("line")
          .attr("y1", d => y(d))
          .attr("y2", d => y(d))
          .attr("x1", margin.left)
          .attr("x2", width - margin.right));

      // ---- X AXIS ----
      svg.append("g")
        .attr("transform", `translate(0,${height - margin.bottom})`)
        .call(d3.axisBottom(x).ticks(10))
        .call(g => g.select(".domain").remove())
        .call(g => g.append("text")
          .attr("x", width - margin.right)
          .attr("y", 30)
          .attr("fill", "currentColor")
          .attr("text-anchor", "end")
          .text("Miles per gallon →"));

      // ---- Y AXIS ----
      svg.append("g")
        .attr("transform", `translate(${margin.left},0)`)
        .call(d3.axisLeft(y))
        .call(g => g.select(".domain").remove())
        .call(g => g.append("text")
          .attr("x", -margin.left)
          .attr("y", 12)
          .attr("fill", "currentColor")
          .attr("text-anchor", "start")
          .text("↑ Horsepower"));

      // ---- DOTS ----
      svg.append("g")
        .attr("fill", "steelblue")
        .selectAll("circle")
        .data(cars)
        .join("circle")
        .attr("cx", d => x(d.mpg))
        .attr("cy", d => y(d.hp))
        .attr("r", 3);

      // ---- LABELS ----
      svg.append("g")
        .selectAll("text")
        .data(cars)
        .join("text")
        .attr("x", d => x(d.mpg) + 6)
        .attr("y", d => y(d.hp))
        .attr("dy", "0.35em")
        .attr("fill", "#000")
        .text(d => d.name);
    });
  }, []);

  return <div ref={ref}></div>;
}
