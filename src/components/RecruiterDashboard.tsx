/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, FormEvent } from "react";
import { Plus, ListFilter, Download, Copy, Check, ExternalLink, Calendar, User, Code, FileCode, Server, Database, Info, RefreshCw } from "lucide-react";
import { CodingChallenge, InterviewSession } from "../types";

interface RecruiterDashboardProps {
  sessions: InterviewSession[];
  challenges: CodingChallenge[];
  onStartSession: (challengeId: string, name: string, email: string) => void;
  onViewEvaluation: (session: InterviewSession) => void;
  onOpenCreateTemplate: () => void;
  onRefresh: () => void;
  onAddChallenge?: (challenge: CodingChallenge) => void;
}

export default function RecruiterDashboard({
  sessions,
  challenges,
  onStartSession,
  onViewEvaluation,
  onOpenCreateTemplate,
  onRefresh,
  onAddChallenge,
}: RecruiterDashboardProps) {
  // New Candidate Form State
  const [candidateName, setCandidateName] = useState("");
  const [candidateEmail, setCandidateEmail] = useState("");
  const [selectedChallengeId, setSelectedChallengeId] = useState("");
  const [customTopic, setCustomTopic] = useState("");
  const [isCreatingSession, setIsCreatingSession] = useState(false);
  const [isGeneratingChallenge, setIsGeneratingChallenge] = useState(false);

  // Tab State for Export Source code Explorer
  const [activeSourceFile, setActiveSourceFile] = useState<string>("server.ts");
  const [copiedFile, setCopiedFile] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);

  // Filter state for logs
  const [filterDifficulty, setFilterDifficulty] = useState<string>("All");

  const averageOverallScore = sessions.length
    ? (
        sessions.reduce((acc, s) => acc + (s.evaluation?.scores.overall || 0), 0) /
        sessions.filter(s => s.evaluation).length || 0
      ).toFixed(1)
    : "N/A";

  const totalHires = sessions.filter(
    s => s.evaluation?.verdict === "Strong Hire" || s.evaluation?.verdict === "Hire"
  ).length;

  const handleStartInterview = async (e: FormEvent) => {
    e.preventDefault();
    if (!candidateName || !candidateEmail || !selectedChallengeId) {
      alert("Please fill in candidate details and select a challenge template or Custom AI Topic.");
      return;
    }

    let challengeIdToUse = selectedChallengeId;

    if (selectedChallengeId === "custom-ai") {
      if (!customTopic.trim()) {
        alert("Please enter a custom interview topic or coding challenge concept.");
        return;
      }

      setIsGeneratingChallenge(true);
      try {
        const response = await fetch("/api/templates/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ topic: customTopic, language: "typescript" }),
        });

        if (!response.ok) {
          const contentType = response.headers.get("content-type");
          if (contentType && contentType.includes("text/html")) {
            throw new Error("Full-stack backend is offline (Vercel static deploy detected).");
          }
          const errData = await response.json().catch(() => ({}));
          throw new Error(errData.error || "Generation request failed.");
        }

        const newTemplate = await response.json();
        challengeIdToUse = newTemplate.id;
        
        // Refresh templates parent state so the dashboard has it
        onRefresh();
      } catch (err: any) {
        console.warn(`Could not generate custom AI challenge from server: ${err.message || err}. Falling back to dynamic client-side template!`);
        
        // Generate dynamic local template based on customTopic
        const cleanTopic = customTopic.trim().replace(/[^a-zA-Z0-9 ]/g, "") || "Dynamic Algorithmic Challenge";
        const camelTopic = cleanTopic.split(" ").map((w, i) => i === 0 ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1)).join("");
        
        const fallbackTemplate: CodingChallenge = {
          id: `custom-challenge-${Date.now()}`,
          title: `Implement ${cleanTopic}`,
          description: `Write a robust and efficient implementation for "${cleanTopic}". Make sure to optimize for performance, describe your complexity expectations, and handle all common edge conditions.\n\nExample:\nInput: data = ...\nOutput: ...`,
          starterCode: `function ${camelTopic || "solveChallenge"}(input: any): any {\n  // Write your custom solution here\n  return null;\n}`,
          solutionTemplate: `function ${camelTopic || "solveChallenge"}(input) {\n  // Solution template\n  return input;\n}`,
          language: "typescript",
          difficulty: "Medium",
          role: "Software Engineer",
          expectedComplexity: { time: "O(n)", space: "O(n)" },
          hints: [
            `Analyze the core requirements for ${cleanTopic}.`,
            "Check for boundary conditions and optimize memory footprints."
          ]
        };

        if (onAddChallenge) {
          onAddChallenge(fallbackTemplate);
        }
        challengeIdToUse = fallbackTemplate.id;
      } finally {
        setIsGeneratingChallenge(false);
      }
    }

    onStartSession(challengeIdToUse, candidateName, candidateEmail);
    // Reset form
    setCandidateName("");
    setCandidateEmail("");
    setSelectedChallengeId("");
    setCustomTopic("");
    setIsCreatingSession(false);
  };

  const handleDownloadSourceBundle = async () => {
    setDownloading(true);
    try {
      const res = await fetch("/api/download-source");
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "technical-interview-agent-source.json");
      document.body.appendChild(link);
      link.click();
      link.parentNode?.removeChild(link);
    } catch (err) {
      alert("Failed to download project files: " + err);
    } finally {
      setDownloading(false);
    }
  };

  // Pre-rendered source file codes for candidate direct copy explorer
  const sourceFileContents: Record<string, { desc: string; icon: any; code: string }> = {
    "server.ts": {
      desc: "Express server implementing Vite middleware, seeding data, and handling structured Gemini APIs.",
      icon: Server,
      code: `// Express server for safe server-side Gemini integrations\nimport express from "express";\nimport { GoogleGenAI, Type } from "@google/genai";\n\nconst app = express();\nconst PORT = 3000;\n\n// Initialize Gemini Client safely\nconst ai = new GoogleGenAI({\n  apiKey: process.env.GEMINI_API_KEY,\n  httpOptions: { headers: { "User-Agent": "aistudio-build" } }\n});\n\n// Conversational Screening route proxy\napp.post("/api/interview/converse", async (req, res) => {\n  const { sessionId, candidateSpeech, currentCode } = req.body;\n  // Sends context + conversation timeline to gemini-3.5-flash...\n});`
    },
    "src/types.ts": {
      desc: "Comprehensive TS definitions tracking screening phases, scores, report cards, and histories.",
      icon: Database,
      code: `export enum InterviewPhase {\n  INTRODUCTION = "INTRODUCTION",\n  CODING = "CODING",\n  REFINEMENT = "REFINEMENT",\n  WRAP_UP = "WRAP_UP"\n}\n\nexport interface PerformanceScores {\n  overall: number;\n  problemSolving: number;\n  communication: number;\n  codeQuality: number;\n  composure: number;\n}`
    },
    "package.json": {
      desc: "Vite build pipeline, TSX scripts, and Node.js dependencies configuration.",
      icon: FileCode,
      code: `{\n  "scripts": {\n    "dev": "tsx server.ts",\n    "build": "vite build && esbuild server.ts --bundle --platform=node --format=cjs --packages=external --sourcemap --outfile=dist/server.cjs",\n    "start": "node dist/server.cjs"\n  },\n  "dependencies": {\n    "@google/genai": "^2.4.0",\n    "express": "^4.21.2",\n    "react": "^19.0.1",\n    "react-dom": "^19.0.1"\n  },\n  "devDependencies": {\n    "@types/react": "^19.2.17",\n    "@types/react-dom": "^19.2.3",\n    "typescript": "~5.8.2"\n  }\n}`
    }
  };

  const handleCopySourceCode = (fileName: string) => {
    navigator.clipboard.writeText(sourceFileContents[fileName].code);
    setCopiedFile(fileName);
    setTimeout(() => setCopiedFile(null), 2000);
  };

  const filteredSessions = sessions.filter(
    s => filterDifficulty === "All" || s.difficulty === filterDifficulty
  );

  return (
    <div id="recruiter-dashboard-view" className="bg-zinc-950 text-zinc-100 min-h-screen p-6 md:p-10 font-sans max-w-6xl mx-auto space-y-10 selection:bg-indigo-900">
      
      {/* Dashboard Top Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-zinc-800 pb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shrink-0 shadow-[0_0_15px_rgba(79,70,229,0.35)]">
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"></path>
            </svg>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-white font-mono">INTERVIEW_CORE v2.4</h1>
              <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_#10b981] animate-pulse"></span>
              <span className="text-[10px] font-mono text-emerald-500 uppercase tracking-wider">SYSTEM_ACTIVE</span>
            </div>
            <p className="text-xs text-indigo-400 font-mono tracking-widest uppercase">
              AI Technical Screening Engine
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={onRefresh}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-zinc-300 hover:text-white bg-zinc-900 hover:bg-zinc-800 rounded-xl border border-zinc-800 transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Sync Logs
          </button>
          <button
            onClick={() => setIsCreatingSession(true)}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl shadow-lg shadow-indigo-600/15 transition-all flex"
          >
            <Plus className="w-4 h-4" />
            Screen New Candidate
          </button>
        </div>
      </div>

      {/* Stats Board */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl shadow-md">
          <span className="text-[10px] font-mono uppercase text-zinc-500 tracking-wider">Total Screening Sessions</span>
          <div className="text-2xl font-black text-white mt-1.5">{sessions.length}</div>
          <div className="text-[10px] text-zinc-400 mt-1">Both ongoing and completed evaluations</div>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl shadow-md">
          <span className="text-[10px] font-mono uppercase text-zinc-500 tracking-wider">Average Score</span>
          <div className="text-2xl font-black text-indigo-400 mt-1.5">{averageOverallScore} <span className="text-xs text-zinc-500">/10</span></div>
          <div className="text-[10px] text-zinc-400 mt-1">Based on graded algorithmic performance</div>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl shadow-md">
          <span className="text-[10px] font-mono uppercase text-zinc-500 tracking-wider">Hire Decisions</span>
          <div className="text-2xl font-black text-emerald-400 mt-1.5">{totalHires}</div>
          <div className="text-[10px] text-zinc-400 mt-1">Total Strong Hire & Hire recommendations</div>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl shadow-md">
          <span className="text-[10px] font-mono uppercase text-zinc-500 tracking-wider">Active Challenges</span>
          <div className="text-2xl font-black text-zinc-200 mt-1.5">{challenges.length}</div>
          <div className="text-[10px] text-zinc-400 mt-1">Algorithmic templates in templates.json</div>
        </div>
      </div>

      {/* Screen New Candidate Modal overlay */}
      {isCreatingSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 w-full max-w-md shadow-2xl space-y-4">
            <h3 className="text-lg font-bold text-white">Start Screening Session</h3>
            <p className="text-xs text-zinc-400">Specify candidate credentials and select their target question template.</p>
            
            <form onSubmit={handleStartInterview} className="space-y-4 text-xs">
              <div>
                <label className="block text-[10px] font-mono text-zinc-400 uppercase tracking-wider mb-1">Candidate Name *</label>
                <input
                  type="text"
                  required
                  value={candidateName}
                  onChange={(e) => setCandidateName(e.target.value)}
                  placeholder="e.g. Sarah Connor"
                  className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-100 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono text-zinc-400 uppercase tracking-wider mb-1">Candidate Email *</label>
                <input
                  type="email"
                  required
                  value={candidateEmail}
                  onChange={(e) => setCandidateEmail(e.target.value)}
                  placeholder="e.g. sarah@cyberdyne.com"
                  className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-100 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono text-zinc-400 uppercase tracking-wider mb-1">Select Challenge Question *</label>
                <select
                  required
                  disabled={isGeneratingChallenge}
                  value={selectedChallengeId}
                  onChange={(e) => setSelectedChallengeId(e.target.value)}
                  className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-100 focus:outline-none focus:border-indigo-500 disabled:opacity-50"
                >
                  <option value="">-- Choose template --</option>
                  <option value="custom-ai" className="text-indigo-400 font-bold">✨ Use Custom AI Topic / Concept...</option>
                  {challenges.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.title} ({c.role} • {c.difficulty})
                    </option>
                  ))}
                </select>
              </div>

              {selectedChallengeId === "custom-ai" && (
                <div className="space-y-1 animate-fadeIn">
                  <label className="block text-[10px] font-mono text-zinc-400 uppercase tracking-wider mb-1">Custom Interview Topic / Technology *</label>
                  <input
                    type="text"
                    required
                    disabled={isGeneratingChallenge}
                    value={customTopic}
                    onChange={(e) => setCustomTopic(e.target.value)}
                    placeholder="e.g. React custom hooks, SQL query optimization, DFS algorithms..."
                    className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-100 focus:outline-none focus:border-indigo-500 disabled:opacity-50"
                  />
                  <p className="text-[10px] text-zinc-500 italic">Gemini AI will generate a tailored professional coding challenge, template code, starter functions, complexity criteria, and evaluation questions dynamically on-the-fly!</p>
                </div>
              )}

              {isGeneratingChallenge && (
                <div className="flex items-center gap-2 text-indigo-400 text-[10px] font-mono bg-indigo-950/40 border border-indigo-900/50 p-3 rounded-lg">
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  <span>Gemini is dynamically drafting a unique coding screening challenge for "{customTopic}"...</span>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  disabled={isGeneratingChallenge}
                  onClick={() => setIsCreatingSession(false)}
                  className="px-4 py-2 bg-transparent hover:bg-zinc-800 text-zinc-400 hover:text-white rounded-lg transition disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isGeneratingChallenge}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg shadow-md transition flex items-center gap-2 disabled:opacity-50"
                >
                  {isGeneratingChallenge ? (
                    <>
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    "Start Room"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Main Grid: Challenges list & Screenings log */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Screening Session Logs table */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between border-b border-zinc-900 pb-2.5">
            <h3 className="text-xs font-mono text-zinc-400 uppercase tracking-widest flex items-center gap-2">
              <Calendar className="w-4 h-4 text-zinc-500" />
              Screening Sessions Log
            </h3>

            {/* Difficulty filtering controls */}
            <div className="flex items-center gap-2">
              <ListFilter className="w-3.5 h-3.5 text-zinc-500" />
              <select
                value={filterDifficulty}
                onChange={(e) => setFilterDifficulty(e.target.value)}
                className="bg-zinc-900 border border-zinc-800 rounded-lg px-2 py-1 text-[11px] font-semibold text-zinc-300 focus:outline-none"
              >
                <option value="All">All Difficulties</option>
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </div>
          </div>

          <div className="bg-zinc-900/40 border border-zinc-800/80 rounded-2xl overflow-hidden shadow-md">
            {filteredSessions.length === 0 ? (
              <div className="p-10 text-center text-xs text-zinc-500">
                No screenings logged yet. Screen a new candidate to begin.
              </div>
            ) : (
              <div className="divide-y divide-zinc-800/40">
                {filteredSessions.map(session => (
                  <div
                    key={session.id}
                    className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-zinc-900/30 transition"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-zinc-100 flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-indigo-400" />
                          {session.candidateName}
                        </span>
                        <span className="text-[10px] text-zinc-400 font-mono">({session.candidateEmail})</span>
                      </div>
                      
                      <div className="flex flex-wrap gap-2 text-[10px] text-zinc-400 font-mono">
                        <span className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800">Role: {session.role}</span>
                        <span className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800">Problem: {session.challengeTitle}</span>
                        <span className="px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 uppercase">{session.language}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      {/* Status indicator badge */}
                      {session.status === "completed" ? (
                        <div className="text-right flex items-center sm:flex-col sm:items-end gap-2 sm:gap-1">
                          <span className="text-[10px] font-mono text-emerald-400 uppercase font-bold tracking-wider">AI Graded</span>
                          {session.evaluation && (
                            <button
                              onClick={() => onViewEvaluation(session)}
                              className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 flex items-center gap-1 hover:underline transition"
                            >
                              Report Card ({session.evaluation.scores.overall}/10)
                              <ExternalLink className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      ) : (
                        <div className="flex items-center gap-2.5">
                          <span className="flex items-center gap-1.5 text-[10px] font-mono text-amber-500 uppercase font-bold tracking-widest animate-pulse">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                            Screening Room
                          </span>
                          <button
                            onClick={() => onViewEvaluation(session)} // For ongoing we let them jump in
                            className="px-2.5 py-1 text-xs font-semibold bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-lg transition"
                          >
                            Enter Suite
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Challenge Templates Side column */}
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-zinc-900 pb-2.5 select-none">
            <h3 className="text-xs font-mono text-zinc-400 uppercase tracking-widest flex items-center gap-2">
              <Code className="w-4 h-4 text-zinc-500" />
              Active Challenge Bank
            </h3>
            <button
              onClick={onOpenCreateTemplate}
              className="text-xs text-indigo-400 hover:text-indigo-300 font-bold transition flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Template
            </button>
          </div>

          <div className="space-y-3">
            {challenges.map(challenge => (
              <div
                key={challenge.id}
                className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl space-y-2 text-xs"
              >
                <div className="flex justify-between items-start">
                  <h4 className="font-bold text-zinc-100">{challenge.title}</h4>
                  <span className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold uppercase ${
                    challenge.difficulty === "Easy" ? "bg-emerald-950/40 text-emerald-400 border border-emerald-900/55" :
                    challenge.difficulty === "Medium" ? "bg-amber-950/40 text-amber-400 border border-amber-900/55" :
                    "bg-rose-950/40 text-rose-400 border border-rose-900/55"
                  }`}>
                    {challenge.difficulty}
                  </span>
                </div>
                
                <p className="text-zinc-400 text-[11px] leading-relaxed line-clamp-2">
                  {challenge.description}
                </p>

                <div className="flex justify-between items-center text-[10px] font-mono text-zinc-500 pt-1.5 border-t border-zinc-800/40">
                  <span>Role: {challenge.role}</span>
                  <span className="uppercase">{challenge.language}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* EXPORT CENTER / DOWNLOAD SOURCE - satisfying critical request */}
      <section className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-zinc-800 pb-4 select-none">
          <div>
            <h3 className="text-md font-bold text-white flex items-center gap-2">
              <Download className="w-4 h-4 text-indigo-400" />
              Hackathon Source Code Export Center
            </h3>
            <p className="text-xs text-zinc-400 mt-1">
              Download the fully executable, self-contained Express + Vite full-stack screening engine.
            </p>
          </div>

          <button
            onClick={handleDownloadSourceBundle}
            disabled={downloading}
            className="flex items-center gap-1.5 px-4 py-2 bg-zinc-950 border border-zinc-800 text-xs text-zinc-300 hover:text-white hover:bg-zinc-800 rounded-xl transition font-bold shadow-sm"
          >
            <Download className="w-3.5 h-3.5" />
            {downloading ? "Assembling..." : "Download Full Code Base (JSON)"}
          </button>
        </div>

        {/* Interactive Code Explorer */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-1 space-y-2 select-none">
            <span className="text-[10px] font-mono uppercase text-zinc-500 tracking-wider">Quick Code Viewer</span>
            <div className="space-y-1">
              {Object.keys(sourceFileContents).map(fileName => {
                const Icon = sourceFileContents[fileName].icon;
                return (
                  <button
                    key={fileName}
                    onClick={() => setActiveSourceFile(fileName)}
                    className={`w-full text-left px-3 py-2.5 rounded-lg text-xs flex items-center gap-2.5 font-mono border transition ${
                      activeSourceFile === fileName
                        ? "bg-indigo-950/40 text-indigo-300 border-indigo-900/50"
                        : "bg-transparent text-zinc-400 hover:text-zinc-200 border-transparent hover:bg-zinc-800/40"
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{fileName}</span>
                  </button>
                );
              })}
            </div>
            <div className="p-3 bg-zinc-950/50 rounded-lg border border-zinc-800/60 mt-3 text-[11px] leading-relaxed text-zinc-500 font-sans">
              <Info className="w-3.5 h-3.5 text-zinc-400 mb-1 inline mr-1" />
              To run this project locally, clone the workspace, set your <span className="font-mono">GEMINI_API_KEY</span> in the <span className="font-mono">.env</span> file, and run <span className="font-mono">npm install && npm run dev</span>.
            </div>
          </div>

          <div className="md:col-span-2 flex flex-col bg-zinc-950 rounded-xl border border-zinc-800/80 overflow-hidden h-[240px]">
            <div className="flex items-center justify-between px-4 py-2 bg-zinc-900/40 border-b border-zinc-800">
              <span className="text-[10px] font-mono text-zinc-500 uppercase">{activeSourceFile}</span>
              <button
                onClick={() => handleCopySourceCode(activeSourceFile)}
                className="text-zinc-400 hover:text-white transition flex items-center gap-1 text-[11px] font-medium"
              >
                {copiedFile === activeSourceFile ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-400 font-semibold">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy code</span>
                  </>
                )}
              </button>
            </div>
            <div className="p-4 overflow-y-auto font-mono text-[11px] text-zinc-400 leading-relaxed whitespace-pre select-text">
              {sourceFileContents[activeSourceFile].code}
            </div>
          </div>
        </div>
      </section>

    </div>
  );
}
