import { useEffect, useRef } from "react";
import * as d3 from "d3";

const ChordChart = () => {
  const ref = useRef();

  useEffect(() => {
    const width = 650;
    const height = 650;
    const outerRadius = Math.min(width, height) * 0.45;
    const innerRadius = outerRadius - 30;

    d3.csv("/limkar-chord-data.csv").then(rows => { 
      // Build unique names
      const names = Array.from(
        new Set(rows.flatMap(d => [d.source, d.target]))
      );

      const index = new Map(names.map((n, i) => [n, i]));
      const matrix = Array.from({ length: names.length }, () =>
        Array(names.length).fill(0)
      );

      rows.forEach(d => {
        matrix[index.get(d.source)][index.get(d.target)] = +d.value;
      });

      d3.select(ref.current).selectAll("*").remove();

      const svg = d3
        .select(ref.current)
        .attr("width", width)
        .attr("height", height)
        .append("g")
        .attr("transform", `translate(${width / 2},${height / 2})`);

      const color = d3.scaleOrdinal(d3.schemeTableau10);

      const chord = d3
        .chord()
        .padAngle(0.06)
        .sortSubgroups(d3.descending);

      const chords = chord(matrix);

      const arc = d3.arc()
        .innerRadius(innerRadius)
        .outerRadius(outerRadius);

      const ribbon = d3.ribbon().radius(innerRadius);

      // GROUP ARCS
      svg.append("g")
        .selectAll("path")
        .data(chords.groups)
        .enter()
        .append("path")
        .attr("d", arc)
        .attr("fill", d => color(d.index))
        .attr("stroke", "#ccc");

      // LABELS
      svg.append("g")
        .selectAll("text")
        .data(chords.groups)
        .enter()
        .append("text")
        .each(d => (d.angle = (d.startAngle + d.endAngle) / 2))
        .attr("dy", ".35em")
        .attr("transform", d => `
          rotate(${(d.angle * 180) / Math.PI - 90})
          translate(${outerRadius + 15})
          ${d.angle > Math.PI ? "rotate(180)" : ""}
        `)
        .style("text-anchor", d => (d.angle > Math.PI ? "end" : "start"))
        .style("font-size", "12px")
        .style("font-weight", "600")
        .text(d => names[d.index]);

      // RIBBONS
      const ribbons = svg.append("g")
        .attr("fill-opacity", 0.75)
        .selectAll("path")
        .data(chords)
        .enter()
        .append("path")
        .attr("d", ribbon)
        .attr("fill", d => color(d.target.index))
        .attr("stroke", "#ddd");

      // INTERACTION
      svg.selectAll("path")
        .on("mouseover", (_, d) => {
          const i = d.index ?? d.source.index;
          ribbons.attr("fill-opacity", r =>
            r.source.index === i || r.target.index === i ? 0.9 : 0.1
          );
        })
        .on("mouseout", () => {
          ribbons.attr("fill-opacity", 0.75);
        });
    });
  }, []);

  return <svg ref={ref} />;
};

export default ChordChart;
