/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState, useRef } from "react";

interface VoiceVisualizerProps {
  state: "idle" | "listening" | "speaking" | "processing";
}

export default function VoiceVisualizer({ state }: VoiceVisualizerProps) {
  const [bars, setBars] = useState<number[]>(Array(24).fill(10));
  const animationRef = useRef<number | null>(null);

  useEffect(() => {
    let tick = 0;
    const updateWaves = () => {
      tick += 1;
      setBars(prev =>
        prev.map((_, i) => {
          let base = 8;
          let variance = 4;
          let speed = 0.15;

          if (state === "listening") {
            // High reactivity, wide gentle ripples
            base = 15;
            variance = 25;
            speed = 0.25;
          } else if (state === "speaking") {
            // Energetic, staggered speech waves
            base = 25;
            variance = 35;
            speed = 0.35;
          } else if (state === "processing") {
            // Calm rhythmic breathing/loading pulse
            base = 12;
            variance = 12;
            speed = 0.08;
          } else {
            // Idle tiny heartbeat
            base = 6;
            variance = 3;
            speed = 0.04;
          }

          // Use sine wave formulas combined with index to create fluid waves
          const factor = Math.sin(tick * speed + i * 0.4) * variance;
          return Math.max(4, base + factor);
        })
      );
      animationRef.current = requestAnimationFrame(updateWaves);
    };

    animationRef.current = requestAnimationFrame(updateWaves);
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [state]);

  const stateColors = {
    idle: "from-zinc-600 to-zinc-400 bg-zinc-500",
    listening: "from-emerald-500 to-teal-400 bg-emerald-400 shadow-emerald-500/20",
    speaking: "from-violet-600 to-indigo-400 bg-violet-500 shadow-indigo-500/20",
    processing: "from-blue-500 to-sky-400 bg-blue-400 shadow-blue-500/20",
  };

  const stateLabels = {
    idle: "System Idle",
    listening: "Listening to your response...",
    speaking: "Interviewer is speaking...",
    processing: "Analyzing response & compiling context...",
  };

  return (
    <div id="voice-visualizer-container" className="flex flex-col items-center justify-center p-6 bg-zinc-950 rounded-2xl border border-zinc-800 shadow-xl">
      <div className="text-xs font-mono text-zinc-500 mb-4 tracking-wider uppercase flex items-center gap-2">
        <span className={`w-2 h-2 rounded-full animate-pulse ${
          state === "listening" ? "bg-emerald-500" :
          state === "speaking" ? "bg-violet-500" :
          state === "processing" ? "bg-blue-500" : "bg-zinc-500"
        }`} />
        {stateLabels[state]}
      </div>

      <div className="h-28 flex items-center justify-center gap-1 w-full max-w-sm px-4">
        {bars.map((height, i) => (
          <div
            key={i}
            className={`w-1.5 rounded-full bg-gradient-to-t transition-all duration-75 ${stateColors[state]}`}
            style={{
              height: `${height}px`,
              opacity: state === "idle" ? 0.4 : 0.9,
            }}
          />
        ))}
      </div>

      {state === "listening" && (
        <div className="mt-4 text-xs font-sans text-emerald-400 animate-pulse">
          Speak clearly. Tap "Stop Speaking" or pause when finished.
        </div>
      )}
    </div>
  );
}
