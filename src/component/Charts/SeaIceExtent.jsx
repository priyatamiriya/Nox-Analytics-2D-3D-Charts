import React, { useEffect, useRef, useState } from "react";
import * as d3 from "d3";

export default function SeaIceExtent() {
  const ref = useRef();
  const [replay, setReplay] = useState(0);

  useEffect(() => {
    d3.csv("/sea-ice-extent.csv", d => ({
      date: new Date(d.date),
      value: +d.extent
    })).then(raw => {

      // safety
      const data = raw.filter(d => !isNaN(d.date) && d.value > 0);

      const width = 928;
      const height = 720;
      const margin = { top: 20, right: 30, bottom: 30, left: 50 };

      d3.select(ref.current).selectAll("*").remove();

      // map all years to same reference year (intrayear)
      const intrayear = (date) => {
        const d = new Date(+date);
        d.setUTCFullYear(2000);
        return d;
      };

      const x = d3.scaleUtc()
        .domain([Date.UTC(2000, 0, 1), Date.UTC(2001, 0, 0)])
        .range([margin.left, width - margin.right]);

      const y = d3.scaleLinear()
        .domain([0, d3.max(data, d => d.value)])
        .nice()
        .range([height - margin.bottom, margin.top]);

      const color = d3.scaleSequential()
        .domain(d3.extent(data, d => d.date.getUTCFullYear()))
        .interpolator(t => d3.interpolateSpectral(1 - t));

      const line = d3.line()
        .defined(d => !isNaN(d.value))
        .x(d => x(intrayear(d.date)))
        .y(d => y(d.value));

      const svg = d3.select(ref.current)
        .append("svg")
        .attr("width", width)
        .attr("height", height)
        .style("background", "#fff");

      // X axis (months)
      svg.append("g")
        .attr("transform", `translate(0,${height - margin.bottom})`)
        .call(d3.axisBottom(x).ticks(width / 80, "%B"))
        .call(g => g.select(".domain").remove());

      // Y axis
      svg.append("g")
        .attr("transform", `translate(${margin.left},0)`)
        .call(d3.axisLeft(y).ticks(null, "s"))
        .call(g => g.select(".domain").remove())
        .call(g =>
          g.selectAll(".tick:not(:first-of-type) line")
            .clone()
            .attr("x2", width - margin.left - margin.right)
            .attr("stroke", "#ddd")
        )
        .call(g =>
          g.append("text")
            .attr("x", -margin.left)
            .attr("y", 12)
            .attr("fill", "currentColor")
            .attr("text-anchor", "start")
            .attr("font-weight", "bold")
            .text("km² (millions)")
        );

      const g = svg.append("g")
        .attr("fill", "none")
        .attr("stroke-width", 1.4);

      // ANIMATION
      (async function animate() {
        for (const [year, values] of d3.group(data, d => d.date.getUTCFullYear())) {
          const path = g.append("path")
            .datum(values)
            .attr("stroke", color(year))
            .attr("d", line)
            .attr("stroke-dasharray", "0,1");

          const length = path.node().getTotalLength();

          await path.transition()
            .duration(700)
            .ease(d3.easeLinear)
            .attr("stroke-dasharray", `${length},${length}`)
            .end();

          const last = values[values.length - 1];
          if (!isNaN(last.value)) {
            g.append("text")
              .attr("x", x(intrayear(last.date)) + 4)
              .attr("y", y(last.value))
              .attr("fill", color(year))
              .attr("font-size", 10)
              .attr("paint-order", "stroke")
              .attr("stroke", "white")
              .attr("stroke-width", 3)
              .text(year);
          }
        }
      })();
    });
  }, [replay]);

  return (
    <div>
      <button
        onClick={() => setReplay(v => v + 1)}
        style={{
          marginBottom: 10,
          background: "#fff",
          border: "1px solid #ddd",
          padding: "6px 12px",
          borderRadius: 6,
          cursor: "pointer"
        }}
      >
        Replay
      </button>

      <div ref={ref}></div>
    </div>
  );
}
