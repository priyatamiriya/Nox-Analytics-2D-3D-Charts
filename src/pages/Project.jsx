import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { fetchExcel, handlePublicCSVParse, handleWBS } from "../Utils/utils";

import Card from "../component/Card";
import DoughnutChart from "../component/Doughnut.Chart";
import DropDown from "../component/DropDown";
import BarChart from "../component/BarChart";
import { statusMap } from "../Utils/utils";
import GanttChart from "../component/GanttChart";
import * as XLSX from "xlsx";
import GanttTimeline from "../component/GanttTimeline";
import GanttSchedule from "../component/GanttSchedule";
 
import AnimatedTreeMap from "../component/Charts/AnimatedTreeMap";
import ConnectScatteredplot from "../component/Charts/ConnectScatteredPlot";
import ScatterplotTour from "../component/Charts/ScatterplotTour";
import TemporalGraph from "../component/Charts/TemporalGraph";
import SmoothZoom from "../component/Charts/SmoothZoom";
import BarChartRace from "../component/Charts/BarChartRace";
import BarChartTransitions from "../component/Charts/BarChartTransitions";
 
 
 
import IndexChart from "../component/Charts/IndexChart";
import StreamGraph from "../component/Charts/StreamGraph.jsx";
import ProjectionBlendCanvas from "../component/Charts/ProjectionBlendCanvas";
import WealthHealthChart from "../component/Charts/WealthHealthChart";
import RotatingGlobe from "../component/Charts/RotatingGlobe";
import ZoomableTreemap from "../component/Charts/ZoomableTreemap";
import ZoomableCirclePacking from "../component/Charts/ZoomableCirclePacking";
import RadialAreaChart from "../component/Charts/RadialAreaChart.jsx";
 





import Boxplot from "../component/Charts/Boxplot.jsx"; 
import GroupBarChart from "../component/Charts/GroupBarChart.jsx";
import HierarchicalEdgeBounding from "../component/Charts/HierarchicalEdgeBounding.jsx";
import Histogram from "../component/Charts/Histogram.jsx";
import PannableChart from "../component/Charts/Pannablechart.jsx";
import Line from "../component/Charts/Line.jsx";
import MovingAverageChart from "../component/Charts/Movingaverage.jsx";
import StackedtoGroupedBarCharts from "../component/Charts/StackedtoGroupedBarCharts.jsx" 



import ChordChart from "../component/Charts/ChordChart.jsx";  
import DirectedChordDiagram from "../component/Charts/DirectedChordDiagram.jsx"; 
import DirectedChordDiagram1 from "../component/Charts/DirectedChordDiagram1.jsx";
import ProjectCompletionBarChart from "../component/Charts/ProjectCompletionBarChart.jsx";
import HorizontalBarChart from "../component/Charts/HorizontalBarChart.jsx";
import DivergingBarChart from "../component/Charts/DivergingBarChart.jsx";
import StackedBarChart from "../component/Charts/StackedBarChart.jsx";
import StackedHorizontalBarChart from "../component/Charts/StackedHorizontalBarChart.jsx";
import StackedNormalizedBarChart from "../component/Charts/StackedNormalizedBarChart.jsx";
import Divergingstackedbarchart from "../component/Charts/Divergingstackedbarchart.jsx";
import MarimekkoChart from "../component/Charts/MarimekkoChart.jsx";
import WorldHistoryTimeline from "../component/Charts/WorldHistoryTimeline.jsx";
import DJICalendarHeatmap from "../component/Charts/DJICalendarHeatmap.jsx";
import VaccineHeatmap from "../component/Charts/VaccineHeatmap.jsx";
import ElectricityCalendarHeatmap from "../component/Charts/ElectricityCalendarHeatmap.jsx";
import MusicRevenueStackedBar from "../component/Charts/MusicRevenueStackedBar.jsx";
import LineChartMissingData from "../component/Charts/LineChartMissingData.jsx";
import MultiLineUnemploymentChart from "../component/Charts/MultiLineUnemploymentChart.jsx";
import SlopeChart from "../component/Charts/SlopeChart.jsx";
import CancerSurvivalSlopeChart from "../component/Charts/CancerSurvivalSlopeChart.jsx";
import MareysTrains from "../component/Charts/MareysTrains.jsx";
import CandlestickChart from "../component/Charts/CandlestickChart.jsx";
import VariableColorLineChart from "../component/Charts/VariableColorLineChart.jsx";
import GradientEncodingLineChart from "../component/Charts/GradientEncodingLineChart.jsx";
import ThresholdEncodingLineChart from "../component/Charts/ThresholdEncodingLineChart.jsx";
import ParallelCoordinates from "../component/Charts/ParallelCoordinates.jsx";
import InequalityChart from "../component/Charts/InequalityChart.jsx";
import NZTouristsChart from "../component/Charts/NZTouristsChart.jsx";
import SeaIceExtent from "../component/Charts/SeaIceExtent.jsx";
import AreaChart from "../component/Charts/AreaChart.jsx";
import AreaWithMissingData from "../component/Charts/AreaWithMissingData.jsx";
import StackedAreaChart from "../component/Charts/StackedAreaChart.jsx";
import NormalizedStackedAreaChart from "../component/Charts/NormalizedStackedAreaChart.jsx";
import USPopulationNormalized from "../component/Charts/USPopulationNormalized.jsx";
import Streamgraph from "../component/Charts/StreamGraph.jsx";
import DifferenceChart from "../component/Charts/DifferenceChart.jsx";
import BandChart from "../component/Charts/BandChart.jsx";
import RidgelinePlot from "../component/Charts/RadialAreaChart.jsx";
import HorizonChart from "../component/Charts/HorizonChart.jsx";
import RealtimeHorizonChart from "../component/Charts/RealtimeHorizonChart.jsx";
import Scatterplot from "../component/Charts/Scatterplot.jsx";
import ScatterplotShapes from "../component/Charts/ScatterplotShapes.jsx";
import ScatterplotMatrix from "../component/Charts/ScatterplotMatrix.jsx";
import DotPlot from "../component/Charts/DotPlot.jsx";
import GlobalTemperatureTrends from "../component/Charts/GlobalTemperatureTrends.jsx";
import BubbleMap from "../component/Charts/BubbleMap.jsx";
import SpikeMap from "../component/Charts/SpikeMap.jsx";
import BubbleChart from "../component/Charts/BubbleChart.jsx";
import BeeswarmChart from "../component/Charts/BeeswarmChart.jsx";
import PercentChangeLineChart from "../component/Charts/PercentChangeLineChart.jsx";
import CalendarHeatmap from "../component/Charts/CalendarHeatmap.jsx";





























const Project = () => {
  const { project_id } = useParams();
  const [approved, setApproved] = useState([]);
  const navigate = useNavigate();
  const [completed, setCompleted] = useState([]);
  const [pending, setPending] = useState([]);
  const [newTotal, setTotal] = useState([]);
  const [chartType, setChartType] = useState("Final Status");
  const [chartData, setChartData] = useState({ high: 0, medium: 0, low: 0 });
  const [changeType, setChangeType] = useState({
    enhancement: "",
    newFeature: "",
  });
  const [inProgressItems, setInProgressItems] = useState([]);
  const [data, setData] = useState([]);
  const [taskData, setTaskData] = useState([]);
  const [scheduleSheetData, setScheduleSheetData] = useState([]);
  const [fetchNew, setFetchNew] = useState(false)
  let commentChartData;

  const chartOptions = [
    {
      key: "Priority",
      label: "Priority",
      onClick: () => handleChartTypeChange("Priority"),
    },
    {
      key: "Impact",
      label: "Impact",
      onClick: () => handleChartTypeChange("Impact"),
    },
    {
      key: "Final Status",
      label: "Final Status",
      onClick: () => handleChartTypeChange("Final Status"),
    },
  ];

  const chnageType = (data) => {
    let filtedByEnhancement = data.filter(
      (item) => item["Change Type"]?.toLowerCase() === "enhancement"
    );

    let filtedByNewFeature = data.filter(
      (item) => item["Change Type"]?.toLowerCase() === "new feature"
    );

    setChangeType({
      enhancement: filtedByEnhancement.length,
      newFeature: filtedByNewFeature.length,
    });
  };
  const getCommentChartData = (changeRequests) => {
    // Filter the change requests based on the presence of comments
    const withComments = changeRequests.filter((item) => {
      const comment = item["Comments/Notes"];
      return typeof comment === "string" && comment.trim() !== ""; // Non-empty comments
    });

    const withoutComments = changeRequests.filter((item) => {
      const comment = item["Comments/Notes"];
      return typeof comment === "string" && comment.trim() === ""; // Empty comments
    });

    // Now you can return the objects as well as the count data
    return {
      withCommentsData: withComments,
      withoutCommentsData: withoutComments,
      chartData: [
        {
          label: "With Comments",
          value: withComments.length,
          color: "#10b981",
        },
        {
          label: "Without Comments",
          value: withoutComments.length,
          color: "#ef4444",
        },
      ],
    };
  };

  const handleNavigateOfCard = (project_id, label) => {
    // Clean the label (convert to lowercase, remove spaces)

    // Map the cleaned key using statusMap
    const status = statusMap[label] || key; // fallback to the key itself if no mapping exists

    // Navigate with the mapped status
    navigate(`/SuperAdmin/Dashboard/${project_id}/details/${status}`);
  };

 useEffect(() => {
  const normalizeKey = (key) =>
    key
      .replace(/[\n\r↵]/g, ' ') // Replace newline-like characters with space
      .replace(/\s+/g, ' ')     // Collapse multiple spaces
      .trim();                  // Trim surrounding spaces

  const loadData = async () => {
    const data = await handlePublicCSVParse(project_id);

    // Clean keys
    const cleanedData = data.map((row) => {
      const cleanedRow = {};
      for (const key in row) {
        const cleanKey = normalizeKey(key);
        cleanedRow[cleanKey] = row[key];
      }
      return cleanedRow;
    });

    setTotal(cleanedData);

    // Filter logic
    const approvedItems = cleanedData.filter(
      (item) => item["Approval Status"]?.trim().toLowerCase() === "approved"
    );

    const completedItems = cleanedData.filter(
      (item) => item["Final Status"]?.trim().toLowerCase() === "completed"
    );

    const pendingItems = cleanedData.filter(
      (item) => item["Approval Status"]?.trim().toLowerCase() === "pending"
    );

    const inProgressItems = cleanedData.filter(
      (item) => item["Final Status"]?.trim().toLowerCase() === "in progress"
    );

    setApproved(approvedItems);
    setCompleted(completedItems);
    setPending(pendingItems);
    setInProgressItems(inProgressItems);

    // ✅ Updated count logic based on the selected field
    const countLevels = (key) => {
      const result = {};

      if (key === "Priority" || key === "Impact") {
        result.high = cleanedData.filter((item) => item[key]?.toLowerCase() === "high").length;
        result.medium = cleanedData.filter((item) => item[key]?.toLowerCase() === "medium").length;
        result.low = cleanedData.filter((item) => item[key]?.toLowerCase() === "low").length;
      } else if (key === "Final Status") {
        result.completed = cleanedData.filter((item) => item[key]?.toLowerCase() === "completed").length;
        result.inProgress = cleanedData.filter((item) => item[key]?.toLowerCase() === "in progress").length;
      }

      return result;
    };

    const priorityCounts = countLevels("Priority");
    const impactCounts = countLevels("Impact");
    const finalStatusCounts = countLevels("Final Status");

    // Set chart data based on selected chart type
    setChartData(
      chartType === "Priority"
        ? priorityCounts
        : chartType === "Impact"
        ? impactCounts
        : chartType === "Final Status"
        ? finalStatusCounts
        : {}
    );

    // Update any other state if needed
    chnageType(data);
    commentChartData = getCommentChartData(data);
  };

 // Other sheets
  const fetchData = async () => {
    const data = await fetchExcel({
      
      path: "/WBS-With-Gantt-Chart-25092024.xlsx",
      range: 6,
      columns: ["TASK TITLE", "TASK OWNER", "START DATE", "DUE DATE", "DURATION"],
    });
    
    setTaskData(data);
  };

  // const fetchData = async () => {
  //   const data = await handleWBS(project_id);
    
    
  //    const cleanedData = data.map((row) => {
  //     const cleanedRow = {};
  //     for (const key in row) {
  //       const cleanKey = normalizeKey(key);
  //       cleanedRow[cleanKey] = row[key];
  //     }
  //     return cleanedRow;
  //   });

  //   setTaskData(cleanedData);
  // };

  const FetchProjectTimeLineSheet = async () => {
    const data = await fetchExcel({
      path: "/Project-Timeline_LimkarEcom(ProjectTimeline).csv",
      range: 30,
      columns: ["CATEGORY", "TASK", "START", "END", "COLOR"],
    });
    setData(data);
  };

  const FetchProjectScheduleSheet = async () => {
    const data = await fetchExcel({
      path: "/Project Schedule_GanttChart_LimkarEcomphase2(GanttChart).csv",
      range: 6,
      columns: ["WBS", "TASK", "LEAD", "START", "END", "DAYS", "% DONE", "WORK DAYS"],
    });
    setScheduleSheetData(data);
  };

  // Load all at once
  fetchData();
  FetchProjectTimeLineSheet();
  FetchProjectScheduleSheet();
  loadData();
}, [project_id, chartType, fetchNew]);


  useEffect(() => {
    // if (taskData.length > 0) {
    //   console.log("Updated taskData:", taskData);
    // }
    // if (data.length > 0) {
    //   console.log("new Updated taskData:", data);
    // }
    // if (scheduleSheetData.length > 0) {
    //   console.log("Schedule Sheet data:", scheduleSheetData);
    // }
    // if (newTotal.length > 0) {
    //   console.log("Total data:", newTotal);
    // }
    if (taskData.length > 0) {
      console.log("Total data:", taskData);
    }
  }, [taskData]);

  const handleChartTypeChange = (selected) => {
    setChartType(selected);
    const combinedData = approved.concat(completed, pending);

    const counts = (key) => ({
      high: combinedData.filter((item) => item[key]?.toLowerCase() === "high")
        .length,
      medium: combinedData.filter(
        (item) => item[key]?.toLowerCase() === "medium"
      ).length,
      low: combinedData.filter((item) => item[key]?.toLowerCase() === "low")
        .length,
      completed: combinedData.filter(
        (item) => item[key]?.toLowerCase() === "completed"
      ).length,
      inProgress: combinedData.filter(
        (item) => item[key]?.toLowerCase() === "in progress"
      ).length,
    });

    setChartData(counts(selected));
  };

  const idMap = {
    "limkar-ecommerce": "Limkar Ecommerce",
    "thalasa-service-desk": "Thalasa Service Desk",
  };





return (
    <div className=" rounded-lg min-h-screen">
      <h1 className="text-2xl font-bold text-center mb-8 text-black dark:text-gray-300">
        {idMap[project_id] || "Project Dashboard"}
      </h1>

      <div className="flex justify-between mb-8">{/* Summary Stats */}
      <h1 className="text-xl text-gray-500 font-bold mb-4">
        Overview of Change Requests
      </h1>
      <button
        onClick={() => setFetchNew(prev => !prev)}
        className="px-4 border dark:bg-black shadow-2xl dark:text-white font-semibold rounded hover:bg-gray-700 hover:text-white transition"
      >
     Pull
      </button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-6">
        <Card
          className="border border-gray-300"
          label="Total Requests"
          count={newTotal.length}
          total={newTotal}
          project_id={project_id}
          handleNavigateOfCard={handleNavigateOfCard}
          color="red"
        />
        <Card
          className="border border-gray-300"
          label="Approved Requests"
          count={approved.length}
          approved={approved}
          project_id={project_id}
          handleNavigateOfCard={handleNavigateOfCard}
          color="green"
        />
        <Card
          className="border border-gray-300"
          label="Completed Requests"
          count={completed.length}
          completed={completed}
          project_id={project_id}
          handleNavigateOfCard={handleNavigateOfCard}
          color="blue"
        />
        <Card
          className="border border-gray-300"
          label="Pending Requests"
          count={pending.length}
          pending={pending}
          project_id={project_id}
          handleNavigateOfCard={handleNavigateOfCard}
          color="yellow"
        />
      </div>
      <div></div>
      <div className="flex gap-6">
        {/* Chart */}
        <div className="bg-white shadow-xl flex flex-col justify-between items-center w-[40%] rounded-lg p-6 border border-gray-200 mb-10">
          <div className="flex justify-center gap-2 items-center w-full mb-4">
       

            <h1 className="text-2xl font-bold">Breakdown by</h1>
            <DropDown
              items={chartOptions}
              label={chartType}
              className="border rounded px-3 py-1 flex gap-2 items-center cursor-pointer"
              icon={null}
            />
          </div>
          <div className="w-full h-full flex justify-center items-center">
            <DoughnutChart
              high={chartData.high}
              medium={chartData.medium}
              low={chartData.low}
              completed={chartData.completed}
              inProgress={chartData.inProgress}
            />
          </div>
        </div>

        <div className="bg-white shadow-xl flex flex-col justify-between items-center w-full rounded-lg p-6 border border-gray-200 mb-10">
          <div className="flex  flex-col  justify-center gap-2 items-center w-full mb-4">
            <h1 className="text-2xl font-bold">Breakdown by Change Type</h1>
           
        <BarChart changeType={changeType} />


          </div>
        </div>
      </div>
      <h1 className="text-xl text-gray-500 font-bold mb-4">
        Overview of Work Breackdown Structure
      </h1>
      <div className="bg-white shadow-xl flex flex-col justify-between items-center w-full rounded-lg p-6 border border-gray-200 mb-10">
        <GanttChart data={taskData} />
      </div>

      <h1 className="text-xl text-gray-500 font-bold mb-4">
        Overview of Project Timeline
      </h1>
      <div className="bg-white shadow-xl flex flex-col justify-between items-center w-full rounded-lg p-6 border border-gray-200 mb-10">
        <GanttTimeline data={data} />
      </div>

      <h1 className="text-xl text-gray-500 font-bold mb-4">
        Overview of Project Schedule
      </h1>
      <div className="bg-white shadow-xl flex flex-col justify-between items-center w-full rounded-lg p-6 border border-gray-200 mb-10">
        <GanttSchedule data={scheduleSheetData} />
      </div>
 
       <AnimatedTreeMap/> 
      <ConnectScatteredplot/> 
      <ScatterplotTour/>
      <TemporalGraph/>
      <SmoothZoom/>
      <BarChartRace/>
      <BarChartTransitions/> 
      <IndexChart/>
      <StreamGraph/>
      <ProjectionBlendCanvas/>
      <WealthHealthChart/> 
      <RotatingGlobe/>
      <ZoomableTreemap/>
      <ZoomableCirclePacking/>  
      <RadialAreaChart/>











<div className="bg-blue-400 space-y-10">
        <Boxplot/>
      </div>

      <div className="bg-white flex justify-center items-center flex-col p-10 rounded-lg mb-10 gap-2">
        <GroupBarChart/>
      </div>

       <div className="flex justify-center items-center flex-col p-10 rounded-lg mb-10 gap-2">
        <HierarchicalEdgeBounding/>
      </div>

       <div className="bg-white flex justify-center items-center flex-col p-10 rounded-lg mb-10 gap-2">
        <Histogram/>    
      </div>

       <div className="bg-white flex justify-center items-center flex-col p-10 rounded-lg mb-10 gap-2">
        <PannableChart/>   
      </div>
     
       <div className="bg-white flex justify-center items-center flex-col p-10 rounded-lg mb-10 gap-2">
        <Line data={data}/>
      </div>

        <div className="bg-white flex justify-center items-center flex-col p-10 rounded-lg mb-10 gap-2">
        <MovingAverageChart/>       
      </div>

       <div className="bg-white flex justify-center items-center flex-col p-10 rounded-lg mb-10 gap-2">
        <StackedtoGroupedBarCharts/>
      </div>




   <div className="space-y-12">
  <div className="bg-white p-6 rounded-lg shadow">
    <ChordChart />
  </div>

  <div className="bg-white p-6 rounded-lg shadow">
    <DirectedChordDiagram />
  </div>
</div>


   <div className="p-6 space-y-6">
      <h1 className="text-xl font-semibold">
        Chord Dependency Diagram
      </h1>

      <div className="bg-white p-4 rounded-lg shadow">
        <DirectedChordDiagram1 />
      </div>
    </div>

  <div style={{ padding: 20 }}>
      <ProjectCompletionBarChart /> 
    </div>

<div style={{ display: "flex", flexDirection: "column", gap: "40px" }}> 
  {/* <ProjectCompletionBarChart /> */}
  <HorizontalBarChart /> 
  <DivergingBarChart />
  <StackedBarChart />
  <div
  style={{
    padding: "0px",
    background: "#ffffff"   
  }}
>
  <h2
    style={{
      color: "#000000",     
      fontSize: "22px",     
      fontWeight: "600",
      marginBottom: "12px",
      paddingLeft: "8px"
    }}
  >
    Stacked Horizontal Bar Chart
  </h2>

  <StackedHorizontalBarChart />
</div>
</div>
<div style={{marginTop:40}}>
  <StackedNormalizedBarChart />
</div>

<div style={{marginTop:40}}>
  <Divergingstackedbarchart  />
</div>


 <div style={{ padding: 20 }}>
      <MarimekkoChart />
    </div>

 <div style={{ padding: 20, minHeight: "1000px", background: "#fff" }}>
  <h2>World History Timeline</h2>
  <WorldHistoryTimeline />
</div>

<div style={{ marginTop: 60 }}>
  <DJICalendarHeatmap />
</div>

<div style={{marginTop:60}}>
  <VaccineHeatmap />
</div>
<div style = {{marginTop:50}}>
  <ElectricityCalendarHeatmap />
</div>

<div style={{marginTop:50}}>
  <MusicRevenueStackedBar />
</div>

<div style={{marginTop:40}}>
  <LineChartMissingData />
</div>

<div style={{marginTop:40}}>
  <MultiLineUnemploymentChart />
</div>

<div style={{marginTop:40}}>
  <SlopeChart />
</div>

<div style={{marginTop:40}}>
  <CancerSurvivalSlopeChart />
</div>

<div style={{marginTop:40}}>
  <MareysTrains />
</div>

<div style={{marginTop:40}}>
  <CandlestickChart />
</div>

<div style={{margin:40}}>
  <VariableColorLineChart />
</div>

<div style={{margin:40}}>
  <GradientEncodingLineChart />
</div>

<div style={{margin:40}}>
  <ThresholdEncodingLineChart />
</div>

 
 <div style={{margin:40}}>
  <InequalityChart />
 </div>

<div style={{margin:40}}>
  <ParallelCoordinates />
</div>

<div style={{margin:40}}>
  <NZTouristsChart />
</div>
<div style={{margin:40}}>
  <SeaIceExtent />
</div>

<div style={{margin:40}}>
  <AreaChart />
</div>

<div style={{margin:40}}>
  <AreaWithMissingData />
</div>
<div style={{margin:40}}>
  <StackedAreaChart />
</div>
<div style={{margin:40}}>
  <NormalizedStackedAreaChart />
</div>
<div style={{margin:40}}>
  <USPopulationNormalized />
</div>

<div style={{margin:40}}>
  <Streamgraph />
</div>
<div style={{margin:40}}>
  <DifferenceChart />
</div>

<div style={{margin:40}}>
  <BandChart />
</div>

<div style={{margin:40}}>
  <RidgelinePlot />
</div>
<div style={{margin:40}}>
  <HorizonChart />
</div>

<div style={{margin:40}}>
  <RealtimeHorizonChart />
</div>
 
<div style={{margin:40}}>
  <Scatterplot />
</div>
<div style={{margin:40}}>
  <ScatterplotShapes />
</div>
<div style={{margin:40}}>
  <ScatterplotMatrix />
</div>
<div style={{margin:40}}>
  <DotPlot />
</div>
<div style={{margin:40}}>
  <GlobalTemperatureTrends />
</div>
<div style={{margin:40}}>
  <BubbleMap />
</div>
<div style={{margin:40}}>
  <SpikeMap />
</div>
<div style={{margin:40}}>
  <BubbleChart />
</div>
<div style={{margin:40}}>
  <BeeswarmChart />
</div>
<div style={{margin:40}}>
  <PercentChangeLineChart />
</div>

<div style={{margin:40}}>
  <CalendarHeatmap />
</div>
























 </div>
  );
};

export default Project;
