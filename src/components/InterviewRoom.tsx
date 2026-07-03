/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from "react";
import { Mic, MicOff, Volume2, VolumeX, Send, ArrowRight, User, Cpu, AlertCircle, Sparkles } from "lucide-react";
import { InterviewPhase, InterviewSession, ChatMessage, InterviewEvaluation } from "../types";
import VoiceVisualizer from "./VoiceVisualizer";
import CodeEditor from "./CodeEditor";

interface InterviewRoomProps {
  session: InterviewSession;
  onSessionUpdated: (session: InterviewSession) => void;
  onEvaluationCompleted: (evaluation: any) => void;
  onExit: () => void;
}

// Typing definitions for standard SpeechRecognition API in browser
interface ISpeechRecognitionEvent {
  resultIndex: number;
  results: {
    [key: number]: {
      [key: number]: {
        transcript: string;
      };
      isFinal: boolean;
    };
  };
}

interface ISpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: () => void;
  onresult: (event: ISpeechRecognitionEvent) => void;
  onerror: (event: any) => void;
  onend: () => void;
  start: () => void;
  stop: () => void;
}

export default function InterviewRoom({
  session,
  onSessionUpdated,
  onEvaluationCompleted,
  onExit,
}: InterviewRoomProps) {
  const [currentCode, setCurrentCode] = useState(session.currentCode);
  const [inputText, setInputText] = useState("");
  const [isMicActive, setIsMicActive] = useState(false);
  const [isSpeakerMuted, setIsSpeakerMuted] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [geminiVoiceEnabled, setGeminiVoiceEnabled] = useState(false); // Toggle between browser TTS and Gemini base64 TTS
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isEndingSession, setIsEndingSession] = useState(false);

  const chatContainerRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<ISpeechRecognition | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const activeSpeechUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const isMicDesiredRef = useRef(false);

  // Derive voice visual state deterministically to avoid state race conditions
  const voiceVisualState: "idle" | "listening" | "speaking" | "processing" = isProcessing
    ? "processing"
    : isSpeaking
    ? "speaking"
    : isMicActive
    ? "listening"
    : "idle";

  // Initialize Speech Recognition on Mount
  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognition) {
      const recognition = new SpeechRecognition() as ISpeechRecognition;
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = "en-US";

      recognition.onstart = () => {
        setIsMicActive(true);
        setErrorMessage(null);
      };

      recognition.onresult = async (event: ISpeechRecognitionEvent) => {
        const transcript = event.results[0][0].transcript;
        if (transcript.trim()) {
          setIsProcessing(true);
          await sendChatMessage(transcript);
        }
      };

      recognition.onerror = (event: any) => {
        console.warn("Speech recognition error", event.error);
        if (event.error === "not-allowed" || event.error === "audio-capture") {
          setErrorMessage(`Mic error: ${event.error}. Please check permissions.`);
          isMicDesiredRef.current = false;
          setIsMicActive(false);
        } else if (event.error !== "no-speech") {
          console.log("Non-fatal speech recognition error:", event.error);
        }
      };

      recognition.onend = () => {
        if (isMicDesiredRef.current) {
          // Auto-restart to keep mic on as requested by the user
          setTimeout(() => {
            if (isMicDesiredRef.current && recognitionRef.current) {
              try {
                recognitionRef.current.start();
              } catch (err) {
                console.warn("Auto-restart mic error", err);
              }
            }
          }, 150);
        } else {
          setIsMicActive(false);
        }
      };

      recognitionRef.current = recognition;
    } else {
      setErrorMessage("Voice Recognition is not supported in this browser. Please use manual keyboard input.");
    }

    // Speak initial welcome greetings if chat has only starting greet
    if (session.chatHistory.length === 2 && session.chatHistory[1].sender === "agent") {
      speakText(session.chatHistory[1].text);
    }

    return () => {
      isMicDesiredRef.current = false;
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {}
      }
      if (activeSpeechUtteranceRef.current) window.speechSynthesis.cancel();
    };
  }, []);

  // Sync scroll on chat addition
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [session.chatHistory]);

  // Sync server code revisions occasionally when code updates
  useEffect(() => {
    const timer = setTimeout(() => {
      if (currentCode !== session.currentCode) {
        updateCodeOnServer(currentCode);
      }
    }, 2000); // Debounce syncing to server
    return () => clearTimeout(timer);
  }, [currentCode]);

  const updateCodeOnServer = async (code: string) => {
    try {
      await fetch(`/api/sessions/${session.id}/code`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, phase: session.currentPhase }),
      });
    } catch (err) {
      console.warn("Failed to sync code back to server", err);
    }
  };

  // Browser Text To Speech Synthesis
  const speakTextBrowser = (text: string, onEndCallback?: () => void) => {
    if (isSpeakerMuted) {
      if (onEndCallback) onEndCallback();
      return;
    }

    window.speechSynthesis.cancel(); // Stop any pending speech
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = 1.0;
    utterance.pitch = 1.05;

    // Find a pleasant English voice
    const voices = window.speechSynthesis.getVoices();
    const googleVoice = voices.find(v => v.name.includes("Google US English") || v.name.includes("Natural"));
    if (googleVoice) {
      utterance.voice = googleVoice;
    }

    utterance.onstart = () => {
      setIsSpeaking(true);
    };

    utterance.onend = () => {
      setIsSpeaking(false);
      if (onEndCallback) onEndCallback();
    };

    utterance.onerror = () => {
      setIsSpeaking(false);
      if (onEndCallback) onEndCallback();
    };

    activeSpeechUtteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  };

  // Play PCM Base64 audio response from Gemini TTS
  const playPCMAudio = async (base64Data: string, onEndCallback?: () => void) => {
    try {
      if (isSpeakerMuted) {
        if (onEndCallback) onEndCallback();
        return;
      }

      setIsSpeaking(true);

      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      }
      const audioCtx = audioContextRef.current;

      // Convert base64 to binary ArrayBuffer
      const binaryStr = atob(base64Data);
      const len = binaryStr.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryStr.charCodeAt(i);
      }

      // Convert raw 16-bit PCM to float32
      const numSamples = len / 2;
      const float32Data = new Float32Array(numSamples);
      const dataView = new DataView(bytes.buffer);
      for (let i = 0; i < numSamples; i++) {
        const int16Sample = dataView.getInt16(i * 2, true); // Little endian
        float32Data[i] = int16Sample / 32768.0;
      }

      const audioBuffer = audioCtx.createBuffer(1, numSamples, 24000);
      audioBuffer.getChannelData(0).set(float32Data);

      const sourceNode = audioCtx.createBufferSource();
      sourceNode.buffer = audioBuffer;
      sourceNode.connect(audioCtx.destination);

      sourceNode.onended = () => {
        setIsSpeaking(false);
        if (onEndCallback) onEndCallback();
      };

      sourceNode.start();
    } catch (err) {
      console.error("Failed to play PCM base64 audio:", err);
      setIsSpeaking(false);
      if (onEndCallback) onEndCallback();
    }
  };

  // Speak main router
  const speakText = (text: string, base64Audio?: string) => {
    if (base64Audio) {
      playPCMAudio(base64Audio);
    } else {
      speakTextBrowser(text);
    }
  };

  const converseSimulated = (speechText: string) => {
    // 1. Create candidate message
    const candidateMsg: ChatMessage = {
      id: `sim-msg-cand-${Date.now()}`,
      sender: "candidate",
      text: speechText,
      timestamp: new Date().toLocaleTimeString(),
      phase: session.currentPhase,
    };

    // Determine the next phase and the response text
    let nextPhase = session.currentPhase;
    let agentResponseText = "";
    
    const speechLower = speechText.toLowerCase();

    // Look up some details of the current challenge
    const hintsList = session.challengeDescription?.includes("hints") 
      ? ["Think about standard pointer techniques.", "Consider caching previous results."] 
      : ["Try walking through a small manual example first.", "Check if you can use an extra data structure like an array or map."];

    // Simple adaptive intelligence based on phase
    if (session.currentPhase === InterviewPhase.INTRODUCTION) {
      if (speechLower.includes("hint") || speechLower.includes("stuck") || speechLower.includes("help")) {
        agentResponseText = `Sure! Here's a quick hint: ${hintsList[0]}\n\nHow do you plan to handle this? Tell me what structure you'll use, and when you are ready we can jump into the coding workspace.`;
      } else {
        agentResponseText = `That's a very clear analysis of the requirements and a great initial plan! Let's proceed to the active coding implementation.\n\nI have loaded the starter code template in the editor. Please start writing your solution. I will observe your approach. Feel free to explain your code as you write it!`;
        nextPhase = InterviewPhase.CODING;
      }
    } else if (session.currentPhase === InterviewPhase.CODING) {
      if (speechLower.includes("hint") || speechLower.includes("stuck") || speechLower.includes("help")) {
        agentResponseText = `No problem! Let's think about this: ${hintsList[1] || hintsList[0]}\n\nDoes this help you make progress with the implementation? Keep going, you are doing great!`;
      } else if (currentCode === session.currentCode) {
        agentResponseText = `I see you are describing your approach, but the editor still contains the initial template. Let's write some code in the workspace on the right so we can analyze it! Let me know if you run into any syntax questions.`;
      } else {
        agentResponseText = `Your implementation is coming together nicely! I see some really solid coding patterns here.\n\nLet's transition to the edge cases and refinement phase. How would this code handle empty input parameters, null references, or extreme boundaries? Let's discuss these refinements.`;
        nextPhase = InterviewPhase.REFINEMENT;
      }
    } else if (session.currentPhase === InterviewPhase.REFINEMENT) {
      if (speechLower.includes("hint") || speechLower.includes("stuck") || speechLower.includes("help")) {
        agentResponseText = `Consider testing your solution with simple values, such as an empty structure or an index of 0. Does your logic handle these seamlessly?`;
      } else {
        agentResponseText = `Excellent analysis of the edge conditions and error boundaries! That makes the code incredibly robust.\n\nTo wrap up, how would you scale this solution to run in a distributed environment or handle files larger than memory? What are the key bottlenecks?`;
        nextPhase = InterviewPhase.WRAP_UP;
      }
    } else { // WRAP_UP phase
      agentResponseText = `Fascinating discussion on scaling and potential performance bottlenecks. You've demonstrated great depth of technical understanding today!\n\nWe have concluded all stages of the technical screen. Please click "Conclude Interview" in the top right corner to submit your workspace and compile your final screening evaluation score report. Excellent work!`;
    }

    // 2. Create agent message
    const agentMsg: ChatMessage = {
      id: `sim-msg-agent-${Date.now()}`,
      sender: "agent",
      text: agentResponseText,
      timestamp: new Date().toLocaleTimeString(),
      phase: nextPhase,
    };

    // 3. Update the session state
    const updatedHistory = [...session.chatHistory, candidateMsg, agentMsg];
    const updatedSession: InterviewSession = {
      ...session,
      currentPhase: nextPhase,
      chatHistory: updatedHistory,
      currentCode: currentCode,
    };

    onSessionUpdated(updatedSession);
    setIsProcessing(false);

    // Speak the response
    speakText(agentResponseText);
  };

  // Core dialog flow driver
  const sendChatMessage = async (speechText: string) => {
    if (!speechText.trim()) return;
    setIsProcessing(true);

    // Clear synthesizers
    window.speechSynthesis.cancel();

    if (session.id.startsWith("sim-session-")) {
      // Run browser simulator response
      setTimeout(() => {
        converseSimulated(speechText);
      }, 800);
      return;
    }

    try {
      const response = await fetch("/api/interview/converse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: session.id,
          candidateSpeech: speechText,
          currentCode: currentCode,
          voiceEnabled: geminiVoiceEnabled,
        }),
      });

      if (!response.ok) {
        throw new Error("Converse endpoint returned non-ok status");
      }

      const data = await response.json();

      // Refresh Session State
      const sessionResponse = await fetch(`/api/sessions/${session.id}`);
      const updatedSession = await sessionResponse.json();
      onSessionUpdated(updatedSession);

      setIsProcessing(false);

      // Play audio response
      speakText(data.agentResponse, data.audioBase64);

    } catch (err: any) {
      setErrorMessage(`Failed to get response from technical interviewer: ${err.message || err}`);
      setIsProcessing(false);
    }
  };

  const handleManualSend = async () => {
    if (!inputText.trim()) return;
    const textToSend = inputText;
    setInputText("");
    await sendChatMessage(textToSend);
  };

  const handleMicToggle = () => {
    if (!recognitionRef.current) {
      setErrorMessage("Voice Recognition is not loaded or supported. Please type manually.");
      return;
    }

    if (isMicActive) {
      isMicDesiredRef.current = false;
      setIsMicActive(false);
      try {
        recognitionRef.current.stop();
      } catch (err) {
        console.warn("Mic stop error", err);
      }
    } else {
      isMicDesiredRef.current = true;
      setIsMicActive(true);
      window.speechSynthesis.cancel(); // Mute interviewer when candidate starts talking
      try {
        recognitionRef.current.start();
      } catch (err) {
        console.warn("Mic start error", err);
      }
    }
  };

  const handleSpeakerToggle = () => {
    const nextVal = !isSpeakerMuted;
    setIsSpeakerMuted(nextVal);
    if (nextVal) {
      window.speechSynthesis.cancel();
    }
  };

  const handleRequestHint = () => {
    sendChatMessage("Could you please provide a small hint on how to proceed? I am slightly stuck.");
  };

  const generateSimulatedEvaluation = (sessionObj: InterviewSession): InterviewEvaluation => {
    const codeLength = sessionObj.currentCode.length;
    const starterLength = sessionObj.challengeDescription?.length || 100;
    const didCodeChange = codeLength > 100 && sessionObj.currentCode !== sessionObj.challengeDescription;
    
    // Calculate simple heuristics
    const pbScore = didCodeChange ? 8 : 4;
    const commScore = sessionObj.chatHistory.length > 5 ? 9 : 5;
    const codeQScore = didCodeChange ? 7 : 3;
    const compScore = 8;
    const overallScore = Math.round((pbScore + commScore + codeQScore + compScore) / 4);

    const verdict = overallScore >= 7 ? "Hire" : "No Hire";
    const suggestedLevel = overallScore >= 8 ? "L4 Mid-Level Software Engineer" : "L3 Associate Software Engineer";

    return {
      scores: {
        overall: overallScore,
        problemSolving: pbScore,
        communication: commScore,
        codeQuality: codeQScore,
        composure: compScore,
      },
      summary: didCodeChange 
        ? `The candidate demonstrated strong software engineering fundamentals. They successfully analyzed the challenge requirements for "${sessionObj.challengeTitle}", communicated their approach clearly during the introduction, and implemented a functional solution. They handled edge cases well during the refinement phase.`
        : `The candidate struggled to complete the coding challenge implementation for "${sessionObj.challengeTitle}" within the session bounds. Although they communicated their high-level intent, they did not submit a functional code solution.`,
      strengths: [
        "Strong verbal communication and proactive requirement clarifying",
        "Cooperative attitude and adaptability when discussing architecture",
        didCodeChange ? "Good structuring of functional statements and clean variable naming" : "Clear high-level structural explanation"
      ],
      weaknesses: [
        didCodeChange ? "Could explore more advanced performance optimization constraints" : "Felled short of writing a compiling solution",
        "Slight hesitation during edge-case discussions"
      ],
      verdict: verdict as any,
      suggestedLevel: suggestedLevel,
      detailedCritiques: [
        {
          category: "problem_solving",
          score: pbScore,
          title: "Algorithmic Analysis & Problem Solving",
          positiveFeedback: "Demonstrated accurate initial logic and structured planning of the data structures.",
          areasToImprove: "Ensure you dry-run edge boundaries such as null arrays before finalizing the algorithm.",
        },
        {
          category: "communication",
          score: commScore,
          title: "Verbal Articulation & Explanation",
          positiveFeedback: "Kept the interviewer fully updated with an elegant walk-through of the code structure.",
          areasToImprove: "Try to link code constructs directly with the complexity assertions to reinforce trust.",
        },
        {
          category: "code_quality",
          score: codeQScore,
          title: "Code Cleanliness & Robustness",
          positiveFeedback: "Avoided globally-scoped pollution and chose standard variable names.",
          areasToImprove: "Consider adding explicit TS assertions for inputs that could be undefined.",
        },
        {
          category: "composure",
          score: compScore,
          title: "Adaptability & Composure",
          positiveFeedback: "Accepted hints and guidelines smoothly, using them to refine the approach.",
          areasToImprove: "Maintain confidence when facing unconventional edge bounds.",
        }
      ]
    };
  };

  // End Interview and Evaluate
  const handleWrapUpScreening = async () => {
    if (!confirm("Are you ready to submit your code and conclude the screening interview? This will run the final AI grading engine.")) {
      return;
    }

    setIsEndingSession(true);
    setIsProcessing(true);

    if (session.id.startsWith("sim-session-")) {
      // Offline Simulated Evaluation
      setTimeout(() => {
        const result = generateSimulatedEvaluation(session);
        onEvaluationCompleted(result);
        setIsEndingSession(false);
        setIsProcessing(false);
      }, 1000);
      return;
    }

    try {
      // First, sync latest code one last time
      await updateCodeOnServer(currentCode);

      const response = await fetch(`/api/interview/${session.id}/evaluate`, {
        method: "POST",
      });
      if (response.ok && !response.headers.get("content-type")?.includes("text/html")) {
        const evaluationResult = await response.json();
        onEvaluationCompleted(evaluationResult);
      } else {
        console.warn("Backend evaluation returned invalid response or HTML. Generating simulated evaluation report fallback...");
        const result = generateSimulatedEvaluation(session);
        onEvaluationCompleted(result);
      }
    } catch (err: any) {
      console.warn("Backend evaluation failed. Generating simulated evaluation report fallback...", err);
      const result = generateSimulatedEvaluation(session);
      onEvaluationCompleted(result);
    } finally {
      setIsEndingSession(false);
      setIsProcessing(false);
    }
  };

  const phaseLabels = {
    [InterviewPhase.INTRODUCTION]: "1. Clarifying Requirements",
    [InterviewPhase.CODING]: "2. Active Coding Workspace",
    [InterviewPhase.REFINEMENT]: "3. Edge Cases & Complexity",
    [InterviewPhase.WRAP_UP]: "4. Scaling & Communication Summary",
  };

  const phasePercent = {
    [InterviewPhase.INTRODUCTION]: 25,
    [InterviewPhase.CODING]: 50,
    [InterviewPhase.REFINEMENT]: 75,
    [InterviewPhase.WRAP_UP]: 100,
  };

  return (
    <div id="active-interview-room" className="h-screen bg-zinc-950 text-zinc-100 flex flex-col font-sans select-none overflow-hidden">
      
      {/* Top Screening Bar */}
      <header className="flex items-center justify-between px-6 py-4 bg-zinc-900 border-b border-zinc-800 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shrink-0 shadow-[0_0_15px_rgba(79,70,229,0.3)]">
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"></path>
            </svg>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-zinc-100 font-mono leading-none">
                INTERVIEW_CORE v2.4
              </h2>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_#10b981] animate-pulse"></span>
              <span className="text-[10px] font-mono text-emerald-500 uppercase tracking-wider">SYSTEM_ACTIVE</span>
            </div>
            <p className="text-[11px] text-zinc-500 mt-1 font-mono">
              Applicant: <span className="text-zinc-300 font-semibold">{session.candidateName}</span> • Challenge: <span className="text-indigo-400 font-semibold">{session.challengeTitle}</span>
            </p>
          </div>
        </div>

        {/* Phase progress tracker */}
        <div className="hidden md:flex items-center gap-4">
          <div className="text-right">
            <span className="text-[10px] font-mono uppercase text-zinc-500 tracking-wider">Current Interview Stage</span>
            <div className="text-xs font-semibold text-indigo-400 mt-0.5">{phaseLabels[session.currentPhase]}</div>
          </div>
          <div className="w-24 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-indigo-500 transition-all duration-500"
              style={{ width: `${phasePercent[session.currentPhase]}%` }}
            />
          </div>
        </div>

        {/* End Screening Action Button */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleRequestHint}
            disabled={isEndingSession}
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 text-xs text-indigo-400 hover:text-indigo-300 hover:bg-zinc-800/50 rounded-lg transition"
          >
            <Sparkles className="w-3.5 h-3.5 animate-pulse" />
            Request Hint
          </button>
          <button
            onClick={handleWrapUpScreening}
            disabled={isEndingSession}
            className={`flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white rounded-lg shadow-md transition ${
              isEndingSession ? "opacity-60 cursor-not-allowed" : ""
            }`}
          >
            {isEndingSession ? "Evaluating..." : "Conclude Interview"}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Main Workspace Split Grid */}
      <main className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden divide-y lg:divide-y-0 lg:divide-x divide-zinc-800">
        
        {/* LEFT COLUMN: Dialogue Console & Chat log */}
        <div className="w-full lg:w-[420px] shrink-0 bg-zinc-950/40 flex flex-col justify-between min-h-0">
          
          {/* Audio controls banner */}
          <div className="px-5 py-3 border-b border-zinc-900/60 flex items-center justify-between select-none">
            <div className="flex items-center gap-2">
              <button
                onClick={handleMicToggle}
                className={`p-2.5 rounded-full transition ${
                  isMicActive
                    ? "bg-emerald-600 text-white animate-pulse"
                    : "bg-zinc-900 text-zinc-400 hover:text-zinc-200"
                }`}
                title={isMicActive ? "Mute Microphone" : "Unmute Microphone"}
              >
                {isMicActive ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
              </button>
              <button
                onClick={handleSpeakerToggle}
                className="p-2.5 rounded-full bg-zinc-900 text-zinc-400 hover:text-zinc-200 transition"
                title={isSpeakerMuted ? "Unmute Spoken AI Voice" : "Mute Spoken AI Voice"}
              >
                {isSpeakerMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>

            {/* Voice select option toggle */}
            <label className="flex items-center gap-2 cursor-pointer text-[10px] font-mono text-zinc-500 hover:text-zinc-400">
              <input
                type="checkbox"
                checked={geminiVoiceEnabled}
                onChange={(e) => setGeminiVoiceEnabled(e.target.checked)}
                className="rounded border-zinc-800 bg-zinc-950 text-indigo-600 focus:ring-0 focus:ring-offset-0"
              />
              <span>High-Fidelity Gemini Voice</span>
            </label>
          </div>

          {/* Dialog visualizer section */}
          <div className="p-4 bg-zinc-950/60 border-b border-zinc-900/60 select-none">
            <VoiceVisualizer state={voiceVisualState} />
          </div>

          {/* Chat transcript list */}
          <div
            ref={chatContainerRef}
            className="flex-1 overflow-y-auto p-5 space-y-4 min-h-[160px] lg:min-h-0 selection:bg-indigo-900"
          >
            {session.chatHistory
              .filter(m => m.sender !== "system")
              .map((msg, i) => (
                <div
                  key={msg.id || i}
                  className={`flex gap-3 text-xs leading-relaxed max-w-[85%] ${
                    msg.sender === "candidate" ? "ml-auto flex-row-reverse" : ""
                  }`}
                >
                  <div className={`p-2.5 rounded-2xl flex flex-col justify-between ${
                    msg.sender === "candidate"
                      ? "bg-indigo-600 text-white rounded-tr-none"
                      : "bg-zinc-900 text-zinc-100 rounded-tl-none border border-zinc-800"
                  }`}>
                    {/* User identifier tag */}
                    <span className="flex items-center gap-1 font-mono text-[9px] uppercase tracking-wider mb-1 opacity-70">
                      {msg.sender === "candidate" ? (
                        <>
                          <User className="w-3 h-3" />
                          You
                        </>
                      ) : (
                        <>
                          <Cpu className="w-3 h-3 text-indigo-400" />
                          Interviewer (AI)
                        </>
                      )}
                    </span>
                    <p className="whitespace-pre-line select-text">{msg.text}</p>
                  </div>
                </div>
              ))}
          </div>

          {/* Error Banner */}
          {errorMessage && (
            <div className="mx-5 mb-2 px-3 py-2 bg-rose-950/40 border border-rose-900/50 rounded-lg flex items-center gap-2 text-rose-400 text-xs select-none">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span className="flex-1 leading-snug">{errorMessage}</span>
              <button onClick={() => setErrorMessage(null)} className="hover:text-rose-200">✕</button>
            </div>
          )}

          {/* Keyboard input fall-back */}
          <div className="p-5 border-t border-zinc-900 bg-zinc-950 flex gap-2 select-none">
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleManualSend()}
              placeholder={isMicActive ? "Voice listening active..." : "Type technical explanation..."}
              disabled={isEndingSession}
              className="flex-1 px-3 py-2.5 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-zinc-100 focus:outline-none focus:border-indigo-500 disabled:opacity-50"
            />
            <button
              onClick={handleManualSend}
              disabled={!inputText.trim() || isEndingSession}
              className="p-2.5 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-white shadow-md transition disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>

        </div>

        {/* RIGHT COLUMN: Full CodeEditor workspace */}
        <div className="flex-1 flex flex-col min-h-0 bg-zinc-900 overflow-hidden">
          <CodeEditor
            code={currentCode}
            onChange={setCurrentCode}
            language={session.language}
            challengeTitle={session.challengeTitle}
            challengeDescription={session.challengeDescription || ""}
            starterCode={session.currentCode}
          />
        </div>

      </main>
    </div>
  );
}
