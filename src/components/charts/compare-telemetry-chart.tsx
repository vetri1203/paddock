"use client";

import { useEffect, useRef } from "react";
import type { ECharts } from "echarts";
import type { TelemetrySample } from "@/domain/types";

export interface CompareTrace {
  code: string;
  color: string;
  samples: TelemetrySample[];
}

export function CompareTelemetryChart({
  a,
  b,
  time,
  maxTime
}: {
  a: CompareTrace;
  b: CompareTrace | null;
  time?: number;
  maxTime?: number;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<ECharts | null>(null);
  const initialTime = useRef({ time, maxTime });
  initialTime.current = { time, maxTime };

  useEffect(() => {
    if (!ref.current) return;
    let disposed = false;
    let chart: ECharts | null = null;
    let observer: ResizeObserver | null = null;

    import("echarts").then((echarts) => {
      if (disposed || !ref.current) return;
      const instance = echarts.init(ref.current, undefined, { renderer: "canvas" });
      chart = instance;
      chartRef.current = instance;
      const traces = [a, b].filter((trace): trace is CompareTrace => trace !== null && trace.samples.length > 0);
      const series: Record<string, unknown>[] = [];
      const channels: Array<{ key: keyof TelemetrySample; name: string; grid: number; axis: number }> = [
        { key: "speedKph", name: "Speed", grid: 0, axis: 0 },
        { key: "throttlePct", name: "Throttle", grid: 1, axis: 1 },
        { key: "brake", name: "Brake", grid: 2, axis: 2 },
        { key: "gear", name: "Gear", grid: 3, axis: 3 }
      ];

      for (const channel of channels) {
        for (const trace of traces) {
          series.push({
            name: `${trace.code} ${channel.name}`,
            type: channel.key === "gear" ? "line" : "line",
            step: channel.key === "gear" ? "end" : undefined,
            xAxisIndex: channel.grid,
            yAxisIndex: channel.axis,
            showSymbol: false,
            data: trace.samples.map((sample) => [Number(sample.seconds.toFixed(3)), sample[channel.key]]),
            lineStyle: { width: channel.key === "brake" ? 1.3 : 1.6, color: trace.color, type: channel.key === "brake" ? "dashed" : "solid" },
            itemStyle: { color: trace.color },
            emphasis: { disabled: true }
          });
        }
      }

      instance.setOption({
        backgroundColor: "transparent",
        animation: false,
        textStyle: { fontFamily: "var(--font-mono), monospace", color: "#9aa7b4", fontSize: 10 },
        legend: { show: false },
        tooltip: {
          trigger: "axis",
          backgroundColor: "#101720",
          borderColor: "#293541",
          textStyle: { color: "#f2f5f8", fontSize: 11 },
          axisPointer: { type: "line", lineStyle: { color: "#42b8d5", opacity: 0.6 } }
        },
        grid: [
          { left: 56, right: 18, top: 12, height: "20%" },
          { left: 56, right: 18, top: "28%", height: "14%" },
          { left: 56, right: 18, top: "47%", height: "12%" },
          { left: 56, right: 18, top: "65%", height: "14%" }
        ],
        xAxis: [0, 1, 2, 3].map((index) => ({
          type: "value",
          gridIndex: index,
          max: initialTime.current.time ?? initialTime.current.maxTime,
          axisLabel: index === 3 ? { color: "#7f8d9b", formatter: "{value}s" } : { show: false },
          axisLine: { lineStyle: { color: "#293541" } },
          splitLine: { show: false }
        })),
        yAxis: [
          { type: "value", gridIndex: 0, name: "km/h", min: 0, nameTextStyle: { color: "#687786", fontSize: 10 }, axisLabel: { color: "#7f8d9b" }, splitLine: { lineStyle: { color: "#202a35" } } },
          { type: "value", gridIndex: 1, name: "%", min: 0, max: 100, nameTextStyle: { color: "#687786", fontSize: 10 }, axisLabel: { color: "#7f8d9b" }, splitLine: { lineStyle: { color: "#202a35" } } },
          { type: "value", gridIndex: 2, name: "Brake", min: 0, max: 100, nameTextStyle: { color: "#687786", fontSize: 10 }, axisLabel: { color: "#7f8d9b" }, splitLine: { lineStyle: { color: "#202a35" } } },
          { type: "value", gridIndex: 3, name: "Gear", min: 0, max: 8, interval: 2, nameTextStyle: { color: "#687786", fontSize: 10 }, axisLabel: { color: "#7f8d9b" }, splitLine: { lineStyle: { color: "#202a35" } } }
        ],
        series
      });

      observer = new ResizeObserver(() => instance.resize());
      observer.observe(ref.current);
      chart = instance;
    });

    return () => {
      disposed = true;
      observer?.disconnect();
      chart?.dispose();
      chartRef.current = null;
    };
  }, [a, b]);

  useEffect(() => {
    if (!chartRef.current) return;
    chartRef.current.setOption(
      {
        xAxis: [0, 1, 2, 3].map(() => ({ max: time ?? maxTime }))
      },
      { lazyUpdate: true }
    );
  }, [time, maxTime]);

  return <div ref={ref} className="h-[700px] w-full" role="img" aria-label={`Telemetry comparison for ${a.code}${b ? ` and ${b.code}` : ""}: speed, throttle, brake and gear against lap time.`} />;
}
