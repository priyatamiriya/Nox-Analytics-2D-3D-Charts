import React, { useEffect, useRef } from "react";
import * as d3 from "d3";

export default function ScatterplotShapes() {
  const ref = useRef();

  useEffect(() => {
    d3.csv("/iris.csv", d => ({
      sepalLength: +d.sepalLength,
      sepalWidth: +d.sepalWidth,
      species: d.species
    })).then(raw => {

      // 🔒 HARD SAFETY (no NaN, no errors)
      const data = raw.filter(
        d =>
          !isNaN(d.sepalLength) &&
          !isNaN(d.sepalWidth) &&
          typeof d.species === "string"
      );

      const width = 928;
      const height = 600;
      const margin = { top: 25, right: 20, bottom: 40, left: 50 };

      d3.select(ref.current).selectAll("*").remove();

      // ---- SCALES ----
      const x = d3.scaleLinear()
        .domain(d3.extent(data, d => d.sepalLength))
        .nice()
        .range([margin.left, width - margin.right]);

      const y = d3.scaleLinear()
        .domain(d3.extent(data, d => d.sepalWidth))
        .nice()
        .range([height - margin.bottom, margin.top]);

      const species = Array.from(new Set(data.map(d => d.species)));

      const color = d3.scaleOrdinal()
        .domain(species)
        .range(d3.schemeCategory10);

      const shape = d3.scaleOrdinal()
        .domain(species)
        .range(
          d3.symbols.slice(0, species.length).map(s =>
            d3.symbol().type(s).size(80)()
          )
        );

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
        .selectAll("line")
        .data(x.ticks())
        .join("line")
          .attr("x1", d => x(d))
          .attr("x2", d => x(d))
          .attr("y1", margin.top)
          .attr("y2", height - margin.bottom);

      svg.append("g")
        .attr("stroke", "currentColor")
        .attr("stroke-opacity", 0.1)
        .selectAll("line")
        .data(y.ticks())
        .join("line")
          .attr("y1", d => y(d))
          .attr("y2", d => y(d))
          .attr("x1", margin.left)
          .attr("x2", width - margin.right);

      // ---- X AXIS ----
      svg.append("g")
        .attr("transform", `translate(0,${height - margin.bottom})`)
        .call(d3.axisBottom(x))
        .call(g => g.select(".domain").remove())
        .call(g =>
          g.append("text")
            .attr("x", width - margin.right)
            .attr("y", 32)
            .attr("fill", "currentColor")
            .attr("text-anchor", "end")
            .text("Sepal length (cm) →")
        );

      // ---- Y AXIS ----
      svg.append("g")
        .attr("transform", `translate(${margin.left},0)`)
        .call(d3.axisLeft(y))
        .call(g => g.select(".domain").remove())
        .call(g =>
          g.append("text")
            .attr("x", -margin.left)
            .attr("y", 12)
            .attr("fill", "currentColor")
            .attr("text-anchor", "start")
            .text("↑ Sepal width (cm)")
        );

      // ---- SYMBOLS ----
      svg.append("g")
        .attr("stroke", "#000")
        .attr("stroke-width", 0.5)
        .selectAll("path")
        .data(data)
        .join("path")
          .attr(
            "transform",
            d => `translate(${x(d.sepalLength)},${y(d.sepalWidth)})`
          )
          .attr("fill", d => color(d.species))
          .attr("d", d => shape(d.species));
    });
  }, []);

  return <div ref={ref}></div>;
}
