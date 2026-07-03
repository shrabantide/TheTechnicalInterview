/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from "react";
import { Sparkles, Terminal, FileCode, Users, Cpu } from "lucide-react";
import { CodingChallenge, InterviewSession, InterviewPhase } from "./types";
import RecruiterDashboard from "./components/RecruiterDashboard";
import InterviewRoom from "./components/InterviewRoom";
import EvaluationReport from "./components/EvaluationReport";
import TemplateModal from "./components/TemplateModal";

type ActiveView = "LANDING" | "DASHBOARD" | "INTERVIEW" | "EVALUATION";

export default function App() {
  const [view, setView] = useState<ActiveView>("LANDING");
  const [sessions, setSessions] = useState<InterviewSession[]>([]);
  const [challenges, setChallenges] = useState<CodingChallenge[]>([]);
  const [activeSession, setActiveSession] = useState<InterviewSession | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Fetch initial templates and session logs
  const fetchData = async () => {
    setIsLoading(true);
    try {
      const tRes = await fetch("/api/templates");
      
      // Fallback if the endpoint is offline or returning HTML (e.g., on Vercel static deployments)
      if (!tRes.ok || tRes.headers.get("content-type")?.includes("text/html")) {
        console.warn("Backend API is returning HTML (likely static deployment like Vercel). Falling back to offline client-side template.");
        const fallbackChallenges: CodingChallenge[] = [
          {
            id: "challenge-1",
            title: "Reverse a Linked List",
            description: "Given the head of a singly linked list, reverse the list, and return the reversed list.\n\nExample:\nInput: head = [1,2,3,4,5]\nOutput: [5,4,3,2,1]",
            starterCode: "function reverseList(head: ListNode | null): ListNode | null {\n  // Write code here\n  return null;\n}",
            solutionTemplate: "function reverseList(head) {\n  let prev = null, curr = head;\n  while (curr) {\n    let next = curr.next;\n    curr.next = prev;\n    prev = curr;\n    curr = next;\n  }\n  return prev;\n}",
            language: "typescript",
            difficulty: "Medium",
            role: "Backend Engineer",
            expectedComplexity: { time: "O(n)", space: "O(1)" },
            hints: ["Use three pointers: prev, curr, and next."]
          }
        ];
        setChallenges(fallbackChallenges);
        setSessions([]);
        return { templates: fallbackChallenges, sessionsData: [] };
      }

      const templates = await tRes.json();
      setChallenges(templates);

      const sRes = await fetch("/api/sessions");
      let sessionsData = [];
      if (sRes.ok && !sRes.headers.get("content-type")?.includes("text/html")) {
        sessionsData = await sRes.json();
      }
      setSessions(sessionsData);
      return { templates, sessionsData };
    } catch (err) {
      console.error("Failed to load initial recruiter data (falling back to offline mock mode):", err);
      const fallbackChallenges: CodingChallenge[] = [
        {
          id: "challenge-1",
          title: "Reverse a Linked List",
          description: "Given the head of a singly linked list, reverse the list, and return the reversed list.\n\nExample:\nInput: head = [1,2,3,4,5]\nOutput: [5,4,3,2,1]",
          starterCode: "function reverseList(head: ListNode | null): ListNode | null {\n  // Write code here\n  return null;\n}",
          solutionTemplate: "function reverseList(head) {\n  let prev = null, curr = head;\n  while (curr) {\n    let next = curr.next;\n    curr.next = prev;\n    prev = curr;\n    curr = next;\n  }\n  return prev;\n}",
          language: "typescript",
          difficulty: "Medium",
          role: "Backend Engineer",
          expectedComplexity: { time: "O(n)", space: "O(1)" },
          hints: ["Use three pointers: prev, curr, and next."]
        }
      ];
      setChallenges(fallbackChallenges);
      setSessions([]);
      return { templates: fallbackChallenges, sessionsData: [] };
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const startSimulatedSession = (challengeId: string, name: string, email: string) => {
    const selectedChallenge = challenges.find(c => c.id === challengeId) || challenges[0] || {
      id: "challenge-1",
      title: "Reverse a Linked List",
      description: "Given the head of a singly linked list, reverse the list, and return the reversed list.\n\nExample:\nInput: head = [1,2,3,4,5]\nOutput: [5,4,3,2,1]",
      starterCode: "function reverseList(head: ListNode | null): ListNode | null {\n  // Write code here\n  return null;\n}",
      solutionTemplate: "function reverseList(head) {\n  let prev = null, curr = head;\n  while (curr) {\n    let next = curr.next;\n    curr.next = prev;\n    prev = curr;\n    curr = next;\n  }\n  return prev;\n}",
      language: "typescript",
      difficulty: "Medium",
      role: "Backend Engineer",
      expectedComplexity: { time: "O(n)", space: "O(1)" },
      hints: ["Use three pointers: prev, curr, and next."]
    };

    const simulatedSession: InterviewSession = {
      id: `sim-session-${Date.now()}`,
      candidateName: name,
      candidateEmail: email,
      challengeId: selectedChallenge.id,
      challengeTitle: selectedChallenge.title,
      challengeDescription: selectedChallenge.description,
      role: selectedChallenge.role,
      language: selectedChallenge.language,
      difficulty: selectedChallenge.difficulty,
      status: "ongoing",
      currentPhase: InterviewPhase.INTRODUCTION,
      chatHistory: [
        {
          id: "system-1",
          sender: "system",
          text: `Interview started in Live Client-Side Mock Simulator Mode. Candidate: ${name}, Challenge: ${selectedChallenge.title}`,
          timestamp: new Date().toLocaleTimeString(),
          phase: InterviewPhase.INTRODUCTION,
        },
        {
          id: "agent-1",
          sender: "agent",
          text: `Hello ${name}! Welcome to your technical interview for the ${selectedChallenge.role} position. Today, we'll be tackling "${selectedChallenge.title}".\n\nTo begin, please read the problem description on the right. Before jumping straight into the code, could you briefly explain your understanding of the requirements and describe your initial high-level approach? Feel free to ask any clarifying questions about edge cases as well!`,
          timestamp: new Date().toLocaleTimeString(),
          phase: InterviewPhase.INTRODUCTION,
        }
      ],
      codeHistory: [
        {
          code: selectedChallenge.starterCode,
          timestamp: new Date().toISOString(),
          phase: InterviewPhase.INTRODUCTION,
        }
      ],
      currentCode: selectedChallenge.starterCode,
      startedAt: new Date().toISOString(),
    };

    setActiveSession(simulatedSession);
    setSessions(prev => {
      if (prev.some(s => s.id === simulatedSession.id)) return prev;
      return [simulatedSession, ...prev];
    });
    setView("INTERVIEW");
  };

  const handleAddChallenge = (newChallenge: CodingChallenge) => {
    setChallenges(prev => {
      if (prev.some(c => c.id === newChallenge.id)) return prev;
      return [...prev, newChallenge];
    });
  };

  const handleStartSession = async (challengeId: string, name: string, email: string) => {
    try {
      const response = await fetch("/api/sessions/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ candidateName: name, candidateEmail: email, challengeId }),
      });
      if (response.ok && !response.headers.get("content-type")?.includes("text/html")) {
        const newSession = await response.json();
        setActiveSession(newSession);
        setView("INTERVIEW");
        // Refetch sessions logs
        fetchData();
      } else {
        console.warn("Backend starting failed or returned HTML. Seamlessly launching high-fidelity Client-Side Mock Simulator Room...");
        startSimulatedSession(challengeId, name, email);
      }
    } catch (err) {
      console.warn("Backend starting threw an error. Seamlessly launching high-fidelity Client-Side Mock Simulator Room...", err);
      startSimulatedSession(challengeId, name, email);
    }
  };

  const handleSaveTemplate = async (newChallenge: Omit<CodingChallenge, "id">) => {
    try {
      const response = await fetch("/api/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newChallenge),
      });
      if (response.ok) {
        // Refresh challenges bank
        fetchData();
      }
    } catch (err) {
      console.error("Failed to store challenge template:", err);
    }
  };

  const handleViewEvaluation = (session: InterviewSession) => {
    setActiveSession(session);
    if (session.status === "completed") {
      setView("EVALUATION");
    } else {
      setView("INTERVIEW");
    }
  };

  const handleEvaluationCompleted = (evaluationResult: any) => {
    if (activeSession) {
      const updated = {
        ...activeSession,
        status: "completed" as const,
        evaluation: evaluationResult,
      };
      setActiveSession(updated);
      setView("EVALUATION");
      fetchData(); // Refetch logs
    }
  };

  return (
    <div className="bg-zinc-950 min-h-screen text-zinc-100 font-sans selection:bg-indigo-900 overflow-x-hidden">
      
      {/* 1. Welcoming Hackathon Landing Portal Screen */}
      {view === "LANDING" && (
        <div className="min-h-screen flex flex-col justify-between p-6 md:p-12 relative overflow-hidden select-none">
          {/* Ambient Glowing Orbs */}
          <div className="absolute top-1/4 left-1/4 w-80 h-80 rounded-full bg-indigo-900/10 blur-[100px] pointer-events-none" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 rounded-full bg-violet-900/10 blur-[120px] pointer-events-none" />

          {/* Top navigation */}
          <header className="flex items-center justify-between border-b border-zinc-900 pb-4 max-w-5xl mx-auto w-full z-10">
            <div className="flex items-center gap-2 font-mono text-xs text-zinc-400 font-bold tracking-wider">
              <Cpu className="w-5 h-5 text-indigo-500 animate-pulse" />
              THE TECHNICAL INTERVIEW AGENT
            </div>
            <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">
              AI-Powered Screening Engine
            </div>
          </header>

          {/* Main Hero Landing card */}
          <main className="max-w-3xl mx-auto text-center space-y-8 py-20 z-10">
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-950/40 border border-indigo-900/50 rounded-full text-[11px] text-indigo-300 font-mono tracking-wide">
              <Sparkles className="w-3.5 h-3.5" />
              Next-Gen Recruitment Technology
            </div>

            <div className="space-y-4">
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-black tracking-tight leading-tight bg-gradient-to-b from-white via-zinc-100 to-zinc-400 bg-clip-text text-transparent">
                First-Round Technical screening,<br />On Voice Autopilot.
              </h1>
              <p className="text-zinc-400 text-sm md:text-base max-w-xl mx-auto leading-relaxed font-light">
                An interactive voice-driven agent that conducts professional engineering interviews, validates algorithm syntax in real-time, and scores candidate communication and logic.
              </p>
            </div>

            {/* Launchers split selectors */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
              <button
                onClick={() => setView("DASHBOARD")}
                className="w-full sm:w-auto px-6 py-3.5 bg-indigo-600 hover:bg-indigo-500 hover:shadow-indigo-500/15 hover:shadow-xl text-white font-bold rounded-2xl shadow-lg transition-all flex items-center justify-center gap-2 text-sm"
              >
                <Users className="w-4 h-4" />
                Recruiter Command Center
              </button>
              
              <button
                onClick={async () => {
                  let currentChallenges = challenges;
                  if (challenges.length === 0) {
                    const data = await fetchData();
                    if (data && data.templates && data.templates.length > 0) {
                      currentChallenges = data.templates;
                    }
                  }
                  // Auto start a quick candidate demo session for evaluator convenience
                  const demoChallengeId = currentChallenges[0]?.id || "challenge-1";
                  handleStartSession(demoChallengeId, "Jane Doe", "jane.doe@sandbox.io");
                }}
                className="w-full sm:w-auto px-6 py-3.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white font-bold rounded-2xl border border-zinc-800 hover:border-zinc-700 transition flex items-center justify-center gap-2 text-sm"
              >
                <Terminal className="w-4 h-4" />
                Launch Mock Candidate Room
              </button>
            </div>

            {/* Visual preview list of key features */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-12 max-w-2xl mx-auto text-left">
              <div className="p-4 bg-zinc-900/40 border border-zinc-900 rounded-xl space-y-1.5">
                <h4 className="text-xs font-bold text-zinc-200">Voice-Driven Oral Q&A</h4>
                <p className="text-[11px] text-zinc-500 leading-normal">Speech-to-text dialogue simulates native interviewer conversations.</p>
              </div>
              <div className="p-4 bg-zinc-900/40 border border-zinc-900 rounded-xl space-y-1.5">
                <h4 className="text-xs font-bold text-zinc-200">Interactive IDE Console</h4>
                <p className="text-[11px] text-zinc-500 leading-normal">Write and execute tests in a sandbox environment directly from your editor.</p>
              </div>
              <div className="p-4 bg-zinc-900/40 border border-zinc-900 rounded-xl space-y-1.5">
                <h4 className="text-xs font-bold text-zinc-200">Dual Critique Engine</h4>
                <p className="text-[11px] text-zinc-500 leading-normal">Gemini evaluates both algorithm complexities and communication clarity.</p>
              </div>
            </div>
          </main>

          {/* Footer branding */}
          <footer className="text-center text-[10px] text-zinc-600 font-mono tracking-widest max-w-5xl mx-auto w-full z-10 pt-10">
            CRAFTED FOR GOOGLE AI STUDIO BUILD HACKATHON
          </footer>
        </div>
      )}

      {/* 2. Recruiter Dashboard Command View */}
      {view === "DASHBOARD" && (
        <div className="animate-fadeIn">
          {/* Custom Header with logo to go back home */}
          <div className="px-6 py-3.5 border-b border-zinc-900 bg-zinc-950 flex items-center justify-between select-none max-w-6xl mx-auto">
            <button
              onClick={() => setView("LANDING")}
              className="flex items-center gap-2 font-mono text-[11px] text-zinc-400 font-bold hover:text-white transition"
            >
              ← Back to portal home
            </button>
            <div className="text-[10px] font-mono text-zinc-600 uppercase tracking-widest">
              RECRUITER WORKSPACE
            </div>
          </div>

          <RecruiterDashboard
            sessions={sessions}
            challenges={challenges}
            onStartSession={handleStartSession}
            onViewEvaluation={handleViewEvaluation}
            onOpenCreateTemplate={() => setIsCreateModalOpen(true)}
            onRefresh={fetchData}
            onAddChallenge={handleAddChallenge}
          />
        </div>
      )}

      {/* 3. Candidate Interview Screening Suite Room */}
      {view === "INTERVIEW" && activeSession && (
        <div className="animate-fadeIn">
          <InterviewRoom
            session={activeSession}
            onSessionUpdated={(updated) => {
              setActiveSession(updated);
            }}
            onEvaluationCompleted={handleEvaluationCompleted}
            onExit={() => setView("DASHBOARD")}
          />
        </div>
      )}

      {/* 4. Complete Report Card score View */}
      {view === "EVALUATION" && activeSession && activeSession.evaluation && (
        <div className="animate-fadeIn">
          {/* Custom Header */}
          <div className="px-6 py-3.5 border-b border-zinc-900 bg-zinc-950 flex items-center justify-between select-none max-w-5xl mx-auto">
            <button
              onClick={() => setView("DASHBOARD")}
              className="flex items-center gap-2 font-mono text-[11px] text-zinc-400 font-bold hover:text-white transition"
            >
              ← Back to logs
            </button>
            <div className="text-[10px] font-mono text-zinc-600 uppercase tracking-widest">
              Candidate scorecard
            </div>
          </div>

          <EvaluationReport
            evaluation={activeSession.evaluation}
            session={activeSession}
            onBack={() => setView("DASHBOARD")}
          />
        </div>
      )}

      {/* Template creation modal overlay */}
      {isCreateModalOpen && (
        <TemplateModal
          onClose={() => setIsCreateModalOpen(false)}
          onSave={handleSaveTemplate}
        />
      )}
    </div>
  );
}
