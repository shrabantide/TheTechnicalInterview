/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useRef, useEffect, KeyboardEvent } from "react";
import { Play, RotateCcw, AlertCircle, CheckCircle, Terminal } from "lucide-react";

interface CodeEditorProps {
  code: string;
  onChange: (newCode: string) => void;
  language: string;
  challengeTitle: string;
  challengeDescription: string;
  starterCode: string;
  timeLimit?: string;
}

export default function CodeEditor({
  code,
  onChange,
  language,
  challengeTitle,
  challengeDescription,
  starterCode,
}: CodeEditorProps) {
  const [terminalOutput, setTerminalOutput] = useState<string>("Console ready. Press 'Run Code' to compile and validate.");
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [runSuccess, setRunSuccess] = useState<boolean | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const lineCount = code.split("\n").length;

  // Handle Tab indentation inside textarea
  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const start = e.currentTarget.selectionStart;
      const end = e.currentTarget.selectionEnd;
      const newValue = code.substring(0, start) + "    " + code.substring(end);
      onChange(newValue);

      // Re-position cursor
      setTimeout(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = textareaRef.current.selectionEnd = start + 4;
        }
      }, 0);
    }
  };

  const handleRunCode = async () => {
    setIsRunning(true);
    setTerminalOutput("Compiling and execution check in progress...");
    setRunSuccess(null);

    try {
      const response = await fetch("/api/code/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, language }),
      });
      const data = await response.json();
      setTerminalOutput(data.output);
      setRunSuccess(data.success);
    } catch (err: any) {
      setTerminalOutput(`Execution error: ${err.message || err}`);
      setRunSuccess(false);
    } finally {
      setIsRunning(false);
    }
  };

  const handleResetCode = () => {
    if (confirm("Are you sure you want to reset your code to the initial starter template?")) {
      onChange(starterCode);
      setTerminalOutput("Console reset. Code restored to original starter template.");
      setRunSuccess(null);
    }
  };

  return (
    <div id="code-editor-workspace" className="flex flex-col h-full bg-zinc-900 rounded-xl border border-zinc-800 shadow-xl overflow-hidden font-sans">
      {/* IDE Header */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-zinc-950 border-b border-zinc-800">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 mr-2">
            <span className="w-3 h-3 rounded-full bg-red-500/80" />
            <span className="w-3 h-3 rounded-full bg-yellow-500/80" />
            <span className="w-3 h-3 rounded-full bg-green-500/80" />
          </div>
          <span className="text-xs font-mono text-zinc-400 font-semibold uppercase tracking-wider">
            IDE Workspace • {language}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleResetCode}
            className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 rounded transition-colors"
            title="Reset to Starter Code"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
          <button
            onClick={handleRunCode}
            disabled={isRunning}
            className={`flex items-center gap-1.5 px-3.5 py-1 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded shadow-md transition-colors ${
              isRunning ? "opacity-60 cursor-not-allowed" : ""
            }`}
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            {isRunning ? "Running..." : "Run Code"}
          </button>
        </div>
      </div>

      {/* Editor Body Grid (Left: Challenge, Right: Editor + Console) */}
      <div className="flex flex-col lg:flex-row flex-1 min-h-0 divide-y lg:divide-y-0 lg:divide-x divide-zinc-800">
        {/* Challenge Description panel */}
        <div className="w-full lg:w-5/12 p-4 overflow-y-auto bg-zinc-950 flex flex-col justify-between max-h-[300px] lg:max-h-none">
          <div>
            <h3 className="text-sm font-semibold text-zinc-100 mb-2 border-b border-zinc-800 pb-1.5">
              {challengeTitle}
            </h3>
            <div className="text-xs text-zinc-300 leading-relaxed space-y-3 whitespace-pre-wrap font-sans">
              {challengeDescription}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-zinc-800/60">
            <div className="flex items-center gap-1.5 text-[11px] font-mono text-zinc-500">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
              <span>Type your response to the AI orally or explain your code revisions.</span>
            </div>
          </div>
        </div>

        {/* Code Input panel + Line numbers */}
        <div className="w-full lg:w-7/12 flex flex-col min-h-0 bg-zinc-900">
          <div className="flex flex-1 min-h-0 relative">
            {/* Gutter Line Numbers */}
            <div className="w-10 select-none bg-zinc-950/60 text-zinc-600 font-mono text-xs text-right pr-2.5 pt-4 border-r border-zinc-800/40">
              {Array.from({ length: Math.max(15, lineCount) }).map((_, i) => (
                <div key={i} className="leading-6">
                  {i + 1}
                </div>
              ))}
            </div>

            {/* Main Textarea Editor */}
            <textarea
              ref={textareaRef}
              value={code}
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={handleKeyDown}
              className="flex-1 p-4 bg-transparent text-zinc-100 font-mono text-xs leading-6 focus:outline-none resize-none overflow-y-auto"
              placeholder="// Write your technical solution here..."
              spellCheck={false}
            />
          </div>

          {/* Console / Terminal Section */}
          <div className="h-36 border-t border-zinc-800 bg-zinc-950 flex flex-col">
            <div className="flex items-center justify-between px-3.5 py-1.5 bg-zinc-900/60 border-b border-zinc-800/40 select-none">
              <div className="flex items-center gap-1.5 text-zinc-400 font-mono text-[10px] uppercase tracking-wider">
                <Terminal className="w-3.5 h-3.5 text-zinc-500" />
                Execution Console
              </div>
              <div>
                {runSuccess === true && (
                  <span className="flex items-center gap-1 text-[10px] text-emerald-400 font-mono uppercase font-bold">
                    <CheckCircle className="w-3 h-3" />
                    Success
                  </span>
                )}
                {runSuccess === false && (
                  <span className="flex items-center gap-1 text-[10px] text-rose-400 font-mono uppercase font-bold">
                    <AlertCircle className="w-3 h-3" />
                    Failed
                  </span>
                )}
              </div>
            </div>
            <pre className="flex-1 p-3 font-mono text-[11px] leading-relaxed text-zinc-400 overflow-y-auto whitespace-pre-wrap select-text selection:bg-indigo-900">
              {terminalOutput}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
