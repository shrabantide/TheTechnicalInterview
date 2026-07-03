/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from "react";
import { Check, X, AlertTriangle, Code, Award, ThumbsUp, ThumbsDown, MessageSquare, Briefcase, Zap } from "lucide-react";
import { InterviewEvaluation, InterviewSession } from "../types";

interface EvaluationReportProps {
  evaluation: InterviewEvaluation;
  session: InterviewSession;
  onBack: () => void;
}

export default function EvaluationReport({ evaluation, session, onBack }: EvaluationReportProps) {
  const [showCode, setShowCode] = useState(false);
  const { scores, summary, strengths, weaknesses, verdict, suggestedLevel, detailedCritiques } = evaluation;

  const verdictStyles = {
    "Strong Hire": "from-emerald-600/20 to-teal-600/20 text-emerald-400 border-emerald-500/40 bg-emerald-950/20",
    "Hire": "from-blue-600/20 to-indigo-600/20 text-blue-400 border-blue-500/40 bg-blue-950/20",
    "No Hire": "from-amber-600/20 to-orange-600/20 text-amber-400 border-amber-500/40 bg-amber-950/20",
    "Strong No Hire": "from-rose-600/20 to-red-600/20 text-rose-400 border-rose-500/40 bg-rose-950/20",
  };

  const getScoreColor = (score: number) => {
    if (score >= 8) return "bg-emerald-500 shadow-emerald-500/20";
    if (score >= 6) return "bg-blue-500 shadow-blue-500/20";
    if (score >= 4) return "bg-amber-500 shadow-amber-500/20";
    return "bg-rose-500 shadow-rose-500/20";
  };

  const getScoreText = (score: number) => {
    if (score >= 8) return "Excellent";
    if (score >= 6) return "Proficient";
    if (score >= 4) return "Needs Practice";
    return "Struggled";
  };

  return (
    <div id="evaluation-report-view" className="bg-zinc-950 text-zinc-100 min-h-screen p-6 md:p-10 font-sans max-w-5xl mx-auto">
      
      {/* Top Banner Navigation */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8 border-b border-zinc-800 pb-6 select-none">
        <div>
          <button
            onClick={onBack}
            className="text-xs font-mono text-indigo-400 hover:text-indigo-300 flex items-center gap-1 mb-2 transition"
          >
            ← Back to recruiter dashboard
          </button>
          <h1 className="text-2xl font-bold tracking-tight">
            Screening Evaluation Report
          </h1>
          <p className="text-zinc-400 text-xs mt-1">
            Candidate: <span className="font-semibold text-zinc-200">{session.candidateName}</span> ({session.candidateEmail}) • Role: <span className="font-semibold text-zinc-200">{session.role}</span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className={`px-4 py-1.5 rounded-full border text-xs font-bold bg-gradient-to-r uppercase tracking-wider ${verdictStyles[verdict] || verdictStyles["Hire"]}`}>
            Verdict: {verdict}
          </div>
          <div className="px-3.5 py-1.5 rounded-full border border-zinc-800 bg-zinc-900 text-zinc-300 text-xs font-semibold">
            Level: {suggestedLevel}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* LEFT COLUMN: Performance Score Summary Card */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-5">
              <Award className="w-24 h-24 text-indigo-500" />
            </div>

            <h3 className="text-xs font-mono text-zinc-400 uppercase tracking-widest mb-6 flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-500" />
              Rating Breakdown
            </h3>

            {/* Overall Score Circle representation */}
            <div className="flex flex-col items-center justify-center mb-8 border-b border-zinc-800/50 pb-6">
              <div className="relative w-28 h-28 rounded-full border-4 border-zinc-800 flex flex-col items-center justify-center bg-zinc-950 shadow-inner">
                <span className="text-4xl font-extrabold tracking-tight text-white">{scores.overall}</span>
                <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider mt-0.5">Scale 1-10</span>
              </div>
              <span className="text-sm font-semibold mt-3 text-zinc-200">Overall Rating</span>
              <span className="text-xs text-indigo-400 font-medium mt-1 font-mono uppercase">{getScoreText(scores.overall)} Performance</span>
            </div>

            {/* Individual Score sliders */}
            <div className="space-y-4">
              {[
                { label: "Problem Solving", val: scores.problemSolving, desc: "Logic & Algorithms" },
                { label: "Communication", val: scores.communication, desc: "Verbal clarity & structure" },
                { label: "Code Quality", val: scores.codeQuality, desc: "Style & robustness" },
                { label: "Composure", val: scores.composure, desc: "Confidence under guidance" },
              ].map((item, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-semibold text-zinc-300">{item.label}</span>
                    <span className="font-mono text-zinc-400 font-bold">{item.val}/10</span>
                  </div>
                  <div className="h-1.5 w-full bg-zinc-950 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full shadow-sm ${getScoreColor(item.val)}`}
                      style={{ width: `${item.val * 10}%` }}
                    />
                  </div>
                  <div className="text-[10px] text-zinc-500 font-mono italic">{item.desc}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Quick challenge summary reference */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 shadow-lg text-xs space-y-3">
            <h4 className="font-bold text-zinc-200 border-b border-zinc-800 pb-1.5 uppercase tracking-wider font-mono text-[10px] text-zinc-400">
              Session Metadata
            </h4>
            <div className="flex justify-between">
              <span className="text-zinc-500">Challenge:</span>
              <span className="font-semibold text-zinc-300">{session.challengeTitle}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Difficulty:</span>
              <span className={`font-semibold ${session.difficulty === "Easy" ? "text-emerald-400" : session.difficulty === "Medium" ? "text-amber-400" : "text-rose-400"}`}>{session.difficulty}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Primary Language:</span>
              <span className="font-semibold text-zinc-300 uppercase font-mono">{session.language}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Completed:</span>
              <span className="font-semibold text-zinc-300">
                {session.completedAt ? new Date(session.completedAt).toLocaleDateString() : "Just now"}
              </span>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Summary + Strengths & Weaknesses + Critiques */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Executive Summary */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-xl">
            <h3 className="text-xs font-mono text-zinc-400 uppercase tracking-widest mb-3 flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-indigo-400" />
              Interviewer Synthesis
            </h3>
            <p className="text-zinc-200 leading-relaxed text-sm whitespace-pre-wrap">
              {summary}
            </p>
          </div>

          {/* Strengths & Weaknesses grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Strengths card */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-lg">
              <h4 className="text-xs font-mono text-emerald-400 uppercase tracking-widest mb-4 flex items-center gap-1.5 font-bold">
                <ThumbsUp className="w-4 h-4 text-emerald-500" />
                Key Strengths
              </h4>
              <ul className="space-y-2 text-xs text-zinc-300">
                {strengths.map((str, i) => (
                  <li key={i} className="flex gap-2.5 items-start">
                    <Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>{str}</span>
                  </li>
                ))}
                {strengths.length === 0 && (
                  <p className="text-zinc-500 italic">No particular strengths highlighted.</p>
                )}
              </ul>
            </div>

            {/* Areas for Growth card */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 shadow-lg">
              <h4 className="text-xs font-mono text-rose-400 uppercase tracking-widest mb-4 flex items-center gap-1.5 font-bold">
                <ThumbsDown className="w-4 h-4 text-rose-500" />
                Areas to Improve
              </h4>
              <ul className="space-y-2 text-xs text-zinc-300">
                {weaknesses.map((weak, i) => (
                  <li key={i} className="flex gap-2.5 items-start">
                    <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                    <span>{weak}</span>
                  </li>
                ))}
                {weaknesses.length === 0 && (
                  <p className="text-zinc-500 italic">No specific weaknesses identified.</p>
                )}
              </ul>
            </div>
          </div>

          {/* Detailed category critiques list */}
          <div className="space-y-4">
            <h3 className="text-xs font-mono text-zinc-400 uppercase tracking-widest mt-8 flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-zinc-500" />
              Detailed Dimensional Critique
            </h3>

            {detailedCritiques.map((crit, idx) => (
              <div key={idx} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 shadow-md space-y-3">
                <div className="flex justify-between items-center border-b border-zinc-800/40 pb-2.5">
                  <div>
                    <h4 className="text-sm font-bold text-zinc-100 capitalize">
                      {crit.title}
                    </h4>
                    <span className="text-[10px] font-mono text-zinc-500 uppercase">Dimension: {crit.category.replace("_", " ")}</span>
                  </div>
                  <div className="flex items-center gap-1.5 bg-zinc-950 px-2.5 py-1 rounded-lg border border-zinc-800">
                    <span className="text-[11px] font-mono text-zinc-400">Score:</span>
                    <span className={`text-xs font-bold font-mono ${crit.score >= 8 ? "text-emerald-400" : crit.score >= 6 ? "text-blue-400" : "text-amber-400"}`}>{crit.score}/10</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs leading-relaxed">
                  <div className="space-y-1">
                    <span className="font-mono text-[10px] text-emerald-500/80 uppercase font-bold tracking-wider">Demonstrated Excellence</span>
                    <p className="text-zinc-300">{crit.positiveFeedback}</p>
                  </div>
                  <div className="space-y-1 border-t md:border-t-0 md:border-l border-zinc-800 pt-3 md:pt-0 md:pl-4">
                    <span className="font-mono text-[10px] text-amber-500/80 uppercase font-bold tracking-wider">Growth Recommendations</span>
                    <p className="text-zinc-300">{crit.areasToImprove}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Toggle Candidate Submitted Code Workspace */}
          <div className="pt-4">
            <button
              onClick={() => setShowCode(!showCode)}
              className="w-full flex items-center justify-between bg-zinc-900 border border-zinc-800 px-5 py-3 rounded-xl hover:bg-zinc-800/80 hover:border-zinc-700 transition"
            >
              <span className="text-xs font-mono text-zinc-300 uppercase tracking-wider flex items-center gap-2">
                <Code className="w-4 h-4 text-indigo-400" />
                {showCode ? "Hide Submitted Candidate Code" : "Show Submitted Candidate Code"}
              </span>
              <span className="text-xs text-indigo-400 font-semibold font-mono">
                {showCode ? "COLLAPSE" : "EXPAND"}
              </span>
            </button>

            {showCode && (
              <div className="mt-3 bg-zinc-950 border border-zinc-800 rounded-xl p-4 overflow-x-auto relative">
                <div className="absolute top-2 right-2 px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-[10px] font-mono text-zinc-500 uppercase select-none">
                  {session.language}
                </div>
                <pre className="text-xs text-zinc-300 font-mono leading-relaxed overflow-x-auto select-text selection:bg-indigo-900">
                  {session.currentCode || "// No code was written."}
                </pre>
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
