import React, { useState } from 'react';
import { ArrowRight, BookOpen, Code2, Layers, Moon, Sun } from 'lucide-react';
import { HERO_IMAGE_URL } from '../data/seedData';
import { Program, Subject, User } from '../types/labmate';

interface LandingViewProps {
  subjects: Subject[];
  programs: Program[];
  currentUser: User | null;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onExploreLabs: () => void;
  onOpenSearch: () => void;
  onOpenSubject: (subjectId: string) => void;
  onOpenFacultyLogin: () => void;
  onOpenDashboard: () => void;
}

export const LandingView: React.FC<LandingViewProps> = ({
  subjects,
  programs,
  currentUser,
  darkMode,
  onToggleDarkMode,
  onExploreLabs,
  onOpenSearch,
  onOpenSubject,
  onOpenFacultyLogin,
  onOpenDashboard,
}) => {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const activeSubjects = subjects.filter((s) => s.status === 'Active');

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-950/95 backdrop-blur border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="font-display text-xl font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            LabMate
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <button
              type="button"
              onClick={onExploreLabs}
              className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Explore Labs
            </button>
            <a
              href="#subjects"
              className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0"
            >
              Subjects
            </a>
            <a
              href="#features"
              className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <button
              type="button"
              onClick={onOpenSearch}
              className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Search
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            {currentUser ? (
              <button
                type="button"
                onClick={onOpenDashboard}
                className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Open Dashboard
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenFacultyLogin}
                className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Faculty Login
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section id="top" className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40">
        <div className="max-w-7xl mx-auto px-6 py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-medium text-blue-600 dark:text-blue-400 mb-4">
                College Laboratory Learning &amp; Program Management
              </p>
              <h1
                className="font-display font-extrabold text-slate-900 dark:text-white tracking-tight leading-[1.08] mb-5"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', textWrap: 'balance' }}
              >
                Learn Every Lab Program. Understand Every Line.
              </h1>
              <p className="text-base lg:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl mb-8">
                One platform for all your college laboratory programs. Learn, practice, and
                understand every experiment step by step.
              </p>

              <div className="flex flex-wrap items-center gap-3 mb-10">
                <button
                  type="button"
                  onClick={onExploreLabs}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Explore Labs
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onOpenFacultyLogin}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-slate-800 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Faculty Login
                </button>
              </div>

              <div className="grid grid-cols-3 gap-6 pt-6 border-t border-slate-200 dark:border-slate-800">
                <div>
                  <div className="text-2xl font-display font-bold text-slate-900 dark:text-white tabular-nums">
                    {activeSubjects.length}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Active Lab Subjects
                  </div>
                </div>
                <div>
                  <div className="text-2xl font-display font-bold text-slate-900 dark:text-white tabular-nums">
                    {programs.filter((p) => p.status === 'Published').length}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Published Experiments
                  </div>
                </div>
                <div>
                  <div className="text-2xl font-display font-bold text-slate-900 dark:text-white tabular-nums">
                    100%
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Line-by-Line Annotated
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 flex">
              <div className="relative w-full min-h-[320px] lg:h-full rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900">
                {!heroImgFailed ? (
                  <img
                    src={HERO_IMAGE_URL}
                    alt="University computer science lab workstation showing syntax-highlighted code and algorithm sketches"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 text-slate-200">
                    <Code2 className="w-12 h-12 text-blue-400 mb-3" />
                    <p className="font-display font-semibold text-lg">LabMate Interactive Code Workspace</p>
                  </div>
                )}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 via-slate-950/55 to-transparent p-6">
                  <div className="font-mono-code text-xs text-sky-300 mb-1">
                    Line 6 · binarySearch.c
                  </div>
                  <div className="font-mono-code text-sm text-white mb-1.5">
                    int mid = low + (high - low) / 2;
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed max-w-md">
                    Computes the midpoint safely without signed integer overflow, halving the
                    remaining sorted search interval each iteration.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Available Subjects Section */}
      <section id="subjects" className="max-w-7xl mx-auto w-full px-6 py-16">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl lg:text-3xl font-bold text-slate-900 dark:text-white mb-2">
              Available Lab Subjects
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
              Subjects and experiment rosters are managed dynamically by department faculty. Add any
              programming language, semester, or number of lab experiments.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenSearch}
            className="text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Search all programs &rarr;
          </button>
        </div>

        {activeSubjects.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {activeSubjects.map((subject) => {
              const subjectPrograms = programs.filter(
                (p) => p.subjectId === subject.id && p.status !== 'Draft'
              );
              const publishedCount = subjectPrograms.filter((p) => p.status === 'Published').length;
              const comingSoonCount = subjectPrograms.filter(
                (p) => p.status === 'Coming Soon'
              ).length;

              return (
                <article
                  key={subject.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col hover:border-blue-500/70 transition-colors"
                >
                  {subject.imageUrl && (
                    <div className="h-40 w-full bg-slate-100 dark:bg-slate-800 overflow-hidden border-b border-slate-200 dark:border-slate-800">
                      <img
                        src={subject.imageUrl}
                        alt={subject.subjectName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <div className="p-6 flex flex-col flex-1">
                    <div className="text-xs text-slate-500 dark:text-slate-400 mb-2 flex items-center gap-1.5 flex-wrap">
                      <span className="font-mono-code font-medium text-blue-600 dark:text-blue-400">
                        {subject.subjectCode}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{subject.semester}</span>
                      <span aria-hidden="true">·</span>
                      <span>{subject.department}</span>
                    </div>

                    <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white mb-2">
                      {subject.subjectName}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed flex-1 mb-5">
                      {subject.description}
                    </p>

                    <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                      <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {publishedCount} published
                        {comingSoonCount > 0 ? ` · ${comingSoonCount} coming soon` : ''}
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenSubject(subject.id)}
                        className="px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        View Subject
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center">
            <p className="font-semibold text-slate-900 dark:text-white mb-1">
              No active lab subjects published yet
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Sign in as Faculty to create subjects and publish experiments.
            </p>
          </div>
        )}
      </section>

      {/* Platform Features */}
      <section
        id="features"
        className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40"
      >
        <div className="max-w-7xl mx-auto px-6 py-16">
          <h2 className="font-display text-2xl lg:text-3xl font-bold text-slate-900 dark:text-white mb-3">
            Built for Practical Lab Mastery
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl mb-10">
            Every experiment combines structured theory, clean syntax-highlighted source code, and
            synchronized line-by-line explanations.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="space-y-2.5">
              <div className="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                <Code2 className="w-5 h-5" />
              </div>
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Interactive Line-by-Line Code Breakdown
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Click any code line or explanation block to illuminate exact line ranges, step
                through execution in order, copy code, or download source files.
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="w-10 h-10 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                <Layers className="w-5 h-5" />
              </div>
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Faculty Curriculum &amp; Staged Publishing
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Add any subject or programming language without writing SQL. Publish completed
                experiments immediately while keeping upcoming weeks as Coming Soon or Draft.
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <BookOpen className="w-5 h-5" />
              </div>
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Student Progress, Bookmarks &amp; PDF Sheets
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Students mark completed experiments, save quick bookmarks for viva preparation,
                review expected terminal output, and print or save lab handouts as PDF.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="border-t border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-6 py-16">
          <h2 className="font-display text-2xl lg:text-3xl font-bold text-slate-900 dark:text-white mb-10">
            How It Works
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
              <div className="text-sm font-display font-bold text-blue-600 dark:text-blue-400 mb-2 tabular-nums">
                01. Organize Subjects
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Faculty create laboratory subjects by semester, department, course code, and
                academic year from a guided management panel.
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
              <div className="text-sm font-display font-bold text-blue-600 dark:text-blue-400 mb-2 tabular-nums">
                02. Annotate &amp; Publish Programs
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Enter aim, algorithm, source code, expected output, complexity analysis, reference
                PDFs, and click code lines to attach clear explanations.
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
              <div className="text-sm font-display font-bold text-blue-600 dark:text-blue-400 mb-2 tabular-nums">
                03. Learn &amp; Track Mastery
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Students explore published experiments, search by language or topic, track
                completions across semesters, and prepare confidently for lab evaluations.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
        <div className="max-w-7xl mx-auto px-6 py-6 flex flex-wrap items-center justify-between gap-4 text-sm text-slate-500 dark:text-slate-400">
          <div>&copy; 2026 LabMate · College Lab Learning &amp; Program Management Platform</div>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={onExploreLabs}
              className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              Student Hub
            </button>
            <button
              type="button"
              onClick={onOpenSearch}
              className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              Search
            </button>
            <button
              type="button"
              onClick={onOpenFacultyLogin}
              className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              Faculty Portal
            </button>
            <button
              type="button"
              onClick={onToggleDarkMode}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Toggle color theme"
            >
              {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              {darkMode ? 'Light' : 'Dark'}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
