import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FileText,
  Printer,
  Terminal,
} from 'lucide-react';
import { Program, Subject } from '../types/labmate';
import { getFileExtension, renderHighlightedLine } from '../utils/syntaxHighlight';

interface ProgramLearningViewProps {
  program: Program;
  subject: Subject;
  isCompleted: boolean;
  isBookmarked: boolean;
  prevProgram: Program | null;
  nextProgram: Program | null;
  onBackToSubject: () => void;
  onOpenProgram: (programId: string) => void;
  onToggleComplete: () => void;
  onToggleBookmark: () => void;
}

export const ProgramLearningView: React.FC<ProgramLearningViewProps> = ({
  program,
  subject,
  isCompleted,
  isBookmarked,
  prevProgram,
  nextProgram,
  onBackToSubject,
  onOpenProgram,
  onToggleComplete,
  onToggleBookmark,
}) => {
  const codeLines = useMemo(() => program.sourceCode.split('\n'), [program.sourceCode]);
  const algorithmSteps = useMemo(
    () =>
      program.algorithm
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
    [program.algorithm]
  );
  const sortedExplanations = useMemo(
    () =>
      [...program.explanations].sort(
        (a, b) => a.sequenceNumber - b.sequenceNumber || a.startLine - b.startLine
      ),
    [program.explanations]
  );

  const [activeExpIdx, setActiveExpIdx] = useState<number>(0);
  const [hoveredRange, setHoveredRange] = useState<[number, number] | null>(null);
  const [copied, setCopied] = useState(false);

  const activeExplanation = sortedExplanations[activeExpIdx] || null;
  const highlightedRange: [number, number] | null =
    hoveredRange ||
    (activeExplanation ? [activeExplanation.startLine, activeExplanation.endLine] : null);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(program.sourceCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored if blocked
    }
  };

  const handleDownloadCode = () => {
    const ext = getFileExtension(program.programmingLanguage);
    const filename = `${subject.subjectCode.toLowerCase()}_exp${program.experimentNumber}.${ext}`;
    const blob = new Blob([program.sourceCode], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleLineClick = (lineNumber: number) => {
    const foundIdx = sortedExplanations.findIndex(
      (exp) => lineNumber >= exp.startLine && lineNumber <= exp.endLine
    );
    if (foundIdx >= 0) {
      setActiveExpIdx(foundIdx);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">
      {/* Top Action Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <button
          type="button"
          onClick={onBackToSubject}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to {subject.subjectName}
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print / Save PDF
          </button>
          <button
            type="button"
            onClick={handleDownloadCode}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-950/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download Code
          </button>
        </div>
      </div>

      {/* SECTION 1: PROGRAM INFORMATION */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 lg:p-7">
        <div className="text-xs text-slate-500 dark:text-slate-400 mb-2 flex items-center gap-2 flex-wrap">
          <span className="font-mono-code font-semibold text-blue-600 dark:text-blue-400">
            {subject.subjectCode}
          </span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">Experiment {program.experimentNumber}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-code">{program.programmingLanguage}</span>
          {isCompleted && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-blue-600 dark:text-blue-400 font-semibold">Completed</span>
            </>
          )}
        </div>

        <h1 className="font-display text-2xl lg:text-3xl font-bold text-slate-900 dark:text-white mb-5">
          {program.title}
        </h1>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-5 border-t border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white mb-1.5">
              Aim
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {program.aim}
            </p>
          </div>
          <div>
            <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white mb-1.5">
              Problem Statement
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {program.problemStatement}
            </p>
          </div>
        </div>

        {program.referenceFileName && program.referenceFileDataUrl && (
          <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span>Reference Document: {program.referenceFileName}</span>
            </div>
            <a
              href={program.referenceFileDataUrl}
              download={program.referenceFileName}
              className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
            >
              Download PDF
            </a>
          </div>
        )}

        {program.programImageUrl && (
          <div className="mt-5 pt-5 border-t border-slate-100 dark:border-slate-800">
            <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white mb-3">
              Program Diagram
            </h2>
            <img
              src={program.programImageUrl}
              alt={`Diagram for ${program.title}`}
              referrerPolicy="no-referrer"
              className="max-h-72 rounded-lg border border-slate-200 dark:border-slate-800 object-contain"
            />
          </div>
        )}
      </section>

      {/* SECTION 2: ALGORITHM */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 lg:p-7">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white mb-4">
          Algorithm
        </h2>
        <ol className="space-y-2.5 text-sm text-slate-700 dark:text-slate-300 list-decimal pl-5 leading-relaxed">
          {algorithmSteps.map((step, i) => (
            <li key={i} className="pl-1">
              {step}
            </li>
          ))}
        </ol>
      </section>

      {/* SECTION 3 & 4: SOURCE CODE + INTERACTIVE LINE-BY-LINE EXPLANATION */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Source Code Editor Container */}
        <div className="lg:col-span-7 bg-slate-950 text-slate-100 rounded-xl border border-slate-800 overflow-hidden lg:sticky lg:top-20">
          <div className="px-4 py-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-slate-300 font-mono-code truncate">
              <span>
                {subject.subjectCode.toLowerCase()}_exp{program.experimentNumber}.
                {getFileExtension(program.programmingLanguage)}
              </span>
              <span className="text-slate-500">·</span>
              <span className="text-slate-400">{program.programmingLanguage}</span>
            </div>

            <div className="flex items-center gap-2 no-print shrink-0">
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy Code'}
              </button>
              <button
                type="button"
                onClick={handleDownloadCode}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Download
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse font-mono-code text-[13px] leading-6">
              <tbody>
                {codeLines.map((line, index) => {
                  const lineNo = index + 1;
                  const isHighlighted =
                    highlightedRange !== null &&
                    lineNo >= highlightedRange[0] &&
                    lineNo <= highlightedRange[1];

                  return (
                    <tr
                      key={lineNo}
                      onClick={() => handleLineClick(lineNo)}
                      className={`cursor-pointer transition-colors ${
                        isHighlighted
                          ? 'bg-blue-500/20'
                          : 'hover:bg-slate-900/80'
                      }`}
                    >
                      <td
                        className={`w-12 text-right pr-3.5 pl-3 py-0.5 select-none border-r border-slate-800/80 tabular-nums ${
                          isHighlighted ? 'text-sky-300 font-semibold' : 'text-slate-500'
                        }`}
                      >
                        {lineNo}
                      </td>
                      <td className="px-4 py-0.5 whitespace-pre">
                        {renderHighlightedLine(line, program.programmingLanguage)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Line-by-Line Explanation Deck */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <div className="flex items-center justify-between gap-3 mb-2">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Line-by-Line Explanation
            </h2>
            {sortedExplanations.length > 1 && (
              <div className="flex items-center gap-1 no-print">
                <button
                  type="button"
                  disabled={activeExpIdx <= 0}
                  onClick={() => setActiveExpIdx((i) => Math.max(0, i - 1))}
                  className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  aria-label="Previous explanation step"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs font-mono-code text-slate-500 dark:text-slate-400 px-1.5 tabular-nums">
                  {activeExpIdx + 1}/{sortedExplanations.length}
                </span>
                <button
                  type="button"
                  disabled={activeExpIdx >= sortedExplanations.length - 1}
                  onClick={() =>
                    setActiveExpIdx((i) => Math.min(sortedExplanations.length - 1, i + 1))
                  }
                  className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  aria-label="Next explanation step"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
            Click or hover any step below (or click any line in the code editor) to highlight exact
            lines.
          </p>

          {sortedExplanations.length > 0 ? (
            <div className="space-y-3">
              {sortedExplanations.map((exp, idx) => {
                const isSelected = idx === activeExpIdx;
                const snippet = codeLines
                  .slice(Math.max(0, exp.startLine - 1), exp.endLine)
                  .join('\n');

                return (
                  <button
                    key={exp.id}
                    type="button"
                    onClick={() => setActiveExpIdx(idx)}
                    onMouseEnter={() => setHoveredRange([exp.startLine, exp.endLine])}
                    onMouseLeave={() => setHoveredRange(null)}
                    className={`w-full text-left rounded-xl p-4 border transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-blue-500 bg-blue-50/70 dark:bg-blue-950/30'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="font-mono-code text-xs font-semibold text-blue-600 dark:text-blue-400 tabular-nums">
                        {exp.startLine === exp.endLine
                          ? `Line ${exp.startLine}`
                          : `Lines ${exp.startLine}–${exp.endLine}`}
                      </span>
                      <span className="text-[11px] text-slate-400 tabular-nums">
                        Step {idx + 1}
                      </span>
                    </div>

                    {snippet && (
                      <pre className="font-mono-code text-xs text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 mb-2.5 overflow-x-auto">
                        {snippet}
                      </pre>
                    )}

                    <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      {exp.explanation}
                    </p>
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No line-by-line explanations have been added for this program yet.
            </p>
          )}
        </div>
      </section>

      {/* SECTION 4B: DEEP-DIVE CODE ANALYSIS */}
      {(program.variablesAndFunctions || program.loopsAndConditions || program.executionWalkthrough) && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 lg:p-7 space-y-5">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Code Walkthrough &amp; Key Constructs
          </h2>
          {(program.variablesAndFunctions || program.loopsAndConditions) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {program.variablesAndFunctions && (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  <h3 className="font-display text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                    Variables &amp; Functions
                  </h3>
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                    {program.variablesAndFunctions}
                  </p>
                </div>
              )}
              {program.loopsAndConditions && (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  <h3 className="font-display text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                    Loops &amp; Conditions
                  </h3>
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                    {program.loopsAndConditions}
                  </p>
                </div>
              )}
            </div>
          )}
          {program.executionWalkthrough && (
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <h3 className="font-display text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                Execution Walkthrough
              </h3>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                {program.executionWalkthrough}
              </p>
            </div>
          )}
        </section>
      )}

      {/* SECTION 5: SAMPLE INPUT & EXPECTED OUTPUT */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 lg:p-7 space-y-4">
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-slate-500 dark:text-slate-400" />
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            {program.sampleInput ? 'Sample Input & Expected Output' : 'Expected Output'}
          </h2>
        </div>
        <div className={`grid grid-cols-1 ${program.sampleInput ? 'md:grid-cols-2' : ''} gap-4`}>
          {program.sampleInput && (
            <div>
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                Sample Input
              </div>
              <pre className="bg-slate-900 text-slate-200 font-mono-code text-sm rounded-xl p-4 border border-slate-800 overflow-x-auto leading-relaxed">
                {program.sampleInput}
              </pre>
            </div>
          )}
          <div>
            {program.sampleInput && (
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                Expected Output
              </div>
            )}
            <pre className="bg-slate-950 text-emerald-300 font-mono-code text-sm rounded-xl p-4 border border-slate-800 overflow-x-auto leading-relaxed">
              {program.expectedOutput || '(No sample output recorded)'}
            </pre>
          </div>
        </div>
      </section>

      {/* SECTION 6: COMPLEXITY ANALYSIS */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 lg:p-7">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white mb-4">
          Complexity Analysis
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">Time Complexity</div>
            <div className="font-mono-code text-lg font-semibold text-blue-600 dark:text-blue-400">
              {program.timeComplexity || 'N/A'}
            </div>
            {program.timeComplexityReasoning && (
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
                {program.timeComplexityReasoning}
              </p>
            )}
          </div>
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">Space Complexity</div>
            <div className="font-mono-code text-lg font-semibold text-indigo-600 dark:text-indigo-400">
              {program.spaceComplexity || 'N/A'}
            </div>
            {program.spaceComplexityReasoning && (
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
                {program.spaceComplexityReasoning}
              </p>
            )}
          </div>
        </div>

        {program.complexityExplanation && (
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {program.complexityExplanation}
          </p>
        )}

        {program.additionalNotes && (
          <div className="mt-5 pt-5 border-t border-slate-100 dark:border-slate-800">
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white mb-1.5">
              Additional Notes
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {program.additionalNotes}
            </p>
          </div>
        )}
      </section>

      {/* SECTION 6B: VIVA QUESTIONS & ANSWERS */}
      {program.vivaQuestions && program.vivaQuestions.length > 0 && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 lg:p-7">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Viva Questions &amp; Answers
            </h2>
            <span className="text-xs font-mono-code text-slate-500 dark:text-slate-400 tabular-nums">
              {program.vivaQuestions.length} questions
            </span>
          </div>
          <div className="space-y-3">
            {program.vivaQuestions.map((qa, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
              >
                <div className="text-sm font-semibold text-slate-900 dark:text-white mb-1">
                  Q{idx + 1}. {qa.question}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {qa.answer}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* SECTION 7: STUDENT LEARNING CONTROLS */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 no-print">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onToggleComplete}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isCompleted
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  : 'bg-blue-600 hover:bg-blue-700 text-white'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              {isCompleted ? 'Completed' : 'Mark as Completed'}
            </button>

            <button
              type="button"
              onClick={onToggleBookmark}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isBookmarked
                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
              {isBookmarked ? 'Bookmarked' : 'Bookmark Program'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {prevProgram && (
              <button
                type="button"
                onClick={() => onOpenProgram(prevProgram.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                Previous Program
              </button>
            )}
            <button
              type="button"
              onClick={onBackToSubject}
              className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Back to Subject
            </button>
            {nextProgram && (
              <button
                type="button"
                onClick={() => onOpenProgram(nextProgram.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Next Program
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
