"use client";

import { useEffect, useRef } from "react";
import type { ECharts } from "echarts";
import type { TelemetrySample } from "@/domain/types";

export function TelemetryChart({ samples, driver }: { samples: TelemetrySample[]; driver: string }) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!ref.current || samples.length === 0) return;
    let disposed = false;
    let chart: ECharts | null = null;
    let observer: ResizeObserver | null = null;

    import("echarts").then((echarts) => {
      if (disposed || !ref.current) return;
      const instance = echarts.init(ref.current, undefined, { renderer: "canvas" });
      chart = instance;
      const time = samples.map((sample) => Number(sample.seconds.toFixed(3)));
      const speed = samples.map((sample) => sample.speedKph);
      const throttle = samples.map((sample) => sample.throttlePct);
      const brake = samples.map((sample) => sample.brake);
      const gear = samples.map((sample) => sample.gear);

      instance.setOption({
        backgroundColor: "transparent",
        animation: false,
        textStyle: { fontFamily: "var(--font-mono), monospace", color: "#9aa7b4", fontSize: 10 },
        grid: [
          { left: 54, right: 18, top: 24, height: "32%" },
          { left: 54, right: 18, top: "45%", height: "22%" },
          { left: 54, right: 18, top: "75%", height: "14%" }
        ],
        tooltip: {
          trigger: "axis",
          backgroundColor: "#101720",
          borderColor: "#293541",
          textStyle: { color: "#f2f5f8", fontSize: 11 },
          axisPointer: { type: "line", lineStyle: { color: "#42b8d5", opacity: 0.6 } }
        },
        legend: {
          top: 0,
          right: 10,
          textStyle: { color: "#9aa7b4", fontSize: 10 },
          itemWidth: 14,
          itemHeight: 2,
          data: ["Speed", "Throttle", "Brake", "Gear"]
        },
        xAxis: [
          { type: "value", gridIndex: 0, axisLabel: { show: false }, axisLine: { lineStyle: { color: "#293541" } }, splitLine: { show: false } },
          { type: "value", gridIndex: 1, axisLabel: { show: false }, axisLine: { lineStyle: { color: "#293541" } }, splitLine: { show: false } },
          {
            type: "value",
            gridIndex: 2,
            name: "Lap time (s)",
            nameLocation: "middle",
            nameGap: 24,
            nameTextStyle: { color: "#687786", fontSize: 10 },
            axisLabel: { color: "#7f8d9b" },
            axisLine: { lineStyle: { color: "#293541" } },
            splitLine: { show: false }
          }
        ],
        yAxis: [
          {
            type: "value",
            gridIndex: 0,
            name: "km/h",
            nameTextStyle: { color: "#687786", fontSize: 10 },
            axisLabel: { color: "#7f8d9b" },
            splitLine: { lineStyle: { color: "#202a35" } },
            min: 0
          },
          {
            type: "value",
            gridIndex: 1,
            name: "%",
            nameTextStyle: { color: "#687786", fontSize: 10 },
            axisLabel: { color: "#7f8d9b" },
            splitLine: { lineStyle: { color: "#202a35" } },
            min: 0,
            max: 100
          },
          {
            type: "value",
            gridIndex: 2,
            name: "Gear",
            nameTextStyle: { color: "#687786", fontSize: 10 },
            axisLabel: { color: "#7f8d9b" },
            splitLine: { lineStyle: { color: "#202a35" } },
            min: 0,
            max: 8,
            interval: 2
          }
        ],
        series: [
          {
            name: "Speed",
            type: "line",
            data: time.map((x, index) => [x, speed[index]]),
            showSymbol: false,
            lineStyle: { width: 1.8, color: "#42b8d5" },
            itemStyle: { color: "#42b8d5" },
            emphasis: { disabled: true }
          },
          {
            name: "Throttle",
            type: "line",
            xAxisIndex: 1,
            yAxisIndex: 1,
            data: time.map((x, index) => [x, throttle[index]]),
            showSymbol: false,
            lineStyle: { width: 1.4, color: "#24c78b" },
            itemStyle: { color: "#24c78b" },
            emphasis: { disabled: true }
          },
          {
            name: "Brake",
            type: "line",
            xAxisIndex: 1,
            yAxisIndex: 1,
            data: time.map((x, index) => [x, brake[index]]),
            showSymbol: false,
            lineStyle: { width: 1.4, color: "#ff6b66" },
            itemStyle: { color: "#ff6b66" },
            emphasis: { disabled: true }
          },
          {
            name: "Gear",
            type: "line",
            step: "end",
            xAxisIndex: 2,
            yAxisIndex: 2,
            data: time.map((x, index) => [x, gear[index]]),
            showSymbol: false,
            lineStyle: { width: 1.4, color: "#f2b84b" },
            itemStyle: { color: "#f2b84b" },
            emphasis: { disabled: true }
          }
        ]
      });

      observer = new ResizeObserver(() => instance.resize());
      observer.observe(ref.current);
      chart = instance;
    });

    return () => {
      disposed = true;
      observer?.disconnect();
      chart?.dispose();
    };
  }, [samples]);

  return (
    <div>
      <div ref={ref} className="h-[540px] w-full" role="img" aria-label={`Telemetry trace for ${driver}: speed, throttle, brake and gear against lap time.`} />
      <details className="mt-3 text-[10px] text-dim">
        <summary className="cursor-pointer">View sampled telemetry table</summary>
        <div className="scroll-x mt-2">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Time (s)</th>
                <th scope="col" className="text-right">Speed (km/h)</th>
                <th scope="col" className="text-right">Throttle (%)</th>
                <th scope="col" className="text-right">Brake</th>
                <th scope="col" className="text-right">Gear</th>
                <th scope="col" className="text-right">RPM</th>
              </tr>
            </thead>
            <tbody>
              {samples
                .filter((_, index) => index % Math.max(1, Math.floor(samples.length / 20)) === 0)
                .map((sample) => (
                  <tr key={sample.date}>
                    <td className="num">{sample.seconds.toFixed(2)}</td>
                    <td className="num text-right">{sample.speedKph ?? "—"}</td>
                    <td className="num text-right">{sample.throttlePct ?? "—"}</td>
                    <td className="num text-right">{sample.brake ?? "—"}</td>
                    <td className="num text-right">{sample.gear ?? "—"}</td>
                    <td className="num text-right">{sample.rpm ?? "—"}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
