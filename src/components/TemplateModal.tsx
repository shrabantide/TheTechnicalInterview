/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, FormEvent } from "react";
import { X, Plus, Trash } from "lucide-react";
import { CodingChallenge } from "../types";

interface TemplateModalProps {
  onClose: () => void;
  onSave: (challenge: Omit<CodingChallenge, "id">) => void;
}

export default function TemplateModal({ onClose, onSave }: TemplateModalProps) {
  const [title, setTitle] = useState("");
  const [role, setRole] = useState("Backend Engineer");
  const [difficulty, setDifficulty] = useState<"Easy" | "Medium" | "Hard">("Medium");
  const [language, setLanguage] = useState<"typescript" | "javascript" | "python">("typescript");
  const [description, setDescription] = useState("");
  const [starterCode, setStarterCode] = useState("");
  const [solutionTemplate, setSolutionTemplate] = useState("");
  const [timeComplexity, setTimeComplexity] = useState("O(n)");
  const [spaceComplexity, setSpaceComplexity] = useState("O(1)");
  const [hints, setHints] = useState<string[]>([""]);

  const handleAddHint = () => {
    setHints([...hints, ""]);
  };

  const handleRemoveHint = (index: number) => {
    const updated = hints.filter((_, i) => i !== index);
    setHints(updated);
  };

  const handleHintChange = (index: number, val: string) => {
    const updated = [...hints];
    updated[index] = val;
    setHints(updated);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title || !description || !starterCode || !solutionTemplate) {
      alert("Please fill in all required fields (Title, Description, Starter Code, Solution).");
      return;
    }

    onSave({
      title,
      role,
      difficulty,
      language,
      description,
      starterCode,
      solutionTemplate,
      expectedComplexity: {
        time: timeComplexity,
        space: spaceComplexity,
      },
      hints: hints.filter(h => h.trim() !== ""),
    });
    onClose();
  };

  return (
    <div id="template-modal-overlay" className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800 select-none">
          <h2 className="text-lg font-bold text-zinc-100 flex items-center gap-2">
            Create Interview Challenge Template
          </h2>
          <button
            onClick={onClose}
            className="p-1 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 rounded-lg transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 p-6 overflow-y-auto space-y-4 text-sm text-zinc-300">
          
          {/* Title & Role */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
                Challenge Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Reverse a Linked List"
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg focus:outline-none focus:border-indigo-500 text-zinc-100"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
                Target Engineering Role
              </label>
              <input
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="e.g. Backend Engineer, Frontend dev"
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg focus:outline-none focus:border-indigo-500 text-zinc-100"
              />
            </div>
          </div>

          {/* Difficulty, Language, Complexity */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
                Difficulty
              </label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as any)}
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg focus:outline-none focus:border-indigo-500 text-zinc-100"
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
                Code Language
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as any)}
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg focus:outline-none focus:border-indigo-500 text-zinc-100"
              >
                <option value="typescript">TypeScript</option>
                <option value="javascript">JavaScript</option>
                <option value="python">Python</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
                Expected Time
              </label>
              <input
                type="text"
                value={timeComplexity}
                onChange={(e) => setTimeComplexity(e.target.value)}
                placeholder="e.g. O(n log n)"
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg focus:outline-none focus:border-indigo-500 text-zinc-100"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
                Expected Space
              </label>
              <input
                type="text"
                value={spaceComplexity}
                onChange={(e) => setSpaceComplexity(e.target.value)}
                placeholder="e.g. O(n)"
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg focus:outline-none focus:border-indigo-500 text-zinc-100"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
              Challenge Description * (Markdown allowed)
            </label>
            <textarea
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="State the problem clearly, give input/output examples and constraint bounds..."
              className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg focus:outline-none focus:border-indigo-500 text-zinc-100 font-mono text-xs leading-relaxed"
            />
          </div>

          {/* Starter Code & Reference Solution */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
                Starter Code Structure *
              </label>
              <textarea
                required
                rows={5}
                value={starterCode}
                onChange={(e) => setStarterCode(e.target.value)}
                placeholder="function solve() {\n    // Write your template...\n}"
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg focus:outline-none focus:border-indigo-500 text-zinc-100 font-mono text-xs leading-relaxed"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
                Ideal Reference Solution *
              </label>
              <textarea
                required
                rows={5}
                value={solutionTemplate}
                onChange={(e) => setSolutionTemplate(e.target.value)}
                placeholder="function solve() {\n    return true; // Complete solution\n}"
                className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg focus:outline-none focus:border-indigo-500 text-zinc-100 font-mono text-xs leading-relaxed"
              />
            </div>
          </div>

          {/* Hints */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                Guided Hints (Supplied as micro-tips when candidate asks)
              </label>
              <button
                type="button"
                onClick={handleAddHint}
                className="flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Hint
              </button>
            </div>
            <div className="space-y-2">
              {hints.map((hint, i) => (
                <div key={i} className="flex gap-2">
                  <input
                    type="text"
                    value={hint}
                    onChange={(e) => handleHintChange(i, e.target.value)}
                    placeholder={`Hint ${i + 1}`}
                    className="flex-1 px-3 py-1.5 bg-zinc-950 border border-zinc-800 rounded-lg focus:outline-none focus:border-indigo-500 text-zinc-100 text-xs"
                  />
                  {hints.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveHint(i)}
                      className="p-1.5 text-rose-400 hover:text-rose-300 hover:bg-zinc-800 rounded-lg transition"
                    >
                      <Trash className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
          
          {/* Submit */}
          <div className="pt-4 border-t border-zinc-800 flex justify-end gap-3 select-none">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 rounded-lg transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg shadow-md transition"
            >
              Create Challenge
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}
