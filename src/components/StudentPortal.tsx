import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Bookmark,
  CheckCircle2,
  Clock,
  Lock,
  LogOut,
  Moon,
  Search,
  Sun,
} from 'lucide-react';
import {
  LabMateStore,
  Program,
  Subject,
  User,
} from '../types/labmate';
import { ProgramLearningView } from './ProgramLearningView';

export type StudentSubView = 'dashboard' | 'subject' | 'search' | 'program';

interface StudentPortalProps {
  store: LabMateStore;
  currentUser: User | null;
  subView: StudentSubView;
  selectedSubjectId: string | null;
  selectedProgramId: string | null;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onNavigateHome: () => void;
  onNavigateDashboard: () => void;
  onNavigateSearch: () => void;
  onOpenSubject: (subjectId: string) => void;
  onOpenProgram: (programId: string) => void;
  onToggleComplete: (programId: string) => void;
  onToggleBookmark: (programId: string) => void;
  onOpenAuth: () => void;
  onOpenFacultyAdmin: () => void;
  onLogout: () => void;
}

export const StudentPortal: React.FC<StudentPortalProps> = ({
  store,
  currentUser,
  subView,
  selectedSubjectId,
  selectedProgramId,
  darkMode,
  onToggleDarkMode,
  onNavigateHome,
  onNavigateDashboard,
  onNavigateSearch,
  onOpenSubject,
  onOpenProgram,
  onToggleComplete,
  onToggleBookmark,
  onOpenAuth,
  onOpenFacultyAdmin,
  onLogout,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterSemester, setFilterSemester] = useState('');
  const [filterDepartment, setFilterDepartment] = useState('');
  const [filterSubject, setFilterSubject] = useState('');
  const [filterLanguage, setFilterLanguage] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  const studentDefaultDept =
    currentUser?.role === 'student' && currentUser.department ? currentUser.department : '';
  const [dashDept, setDashDept] = useState<string>(studentDefaultDept);
  const [dashSemester, setDashSemester] = useState<string>('');
  const [browsingAllDepts, setBrowsingAllDepts] = useState<boolean>(!studentDefaultDept);

  const effectiveDashDept = browsingAllDepts ? '' : dashDept || studentDefaultDept;

  const activeSubjects = useMemo(
    () => store.subjects.filter((s) => s.status === 'Active'),
    [store.subjects]
  );

  const dashboardSubjects = useMemo(
    () =>
      activeSubjects.filter((s) => {
        if (effectiveDashDept && s.department !== effectiveDashDept) return false;
        if (dashSemester && s.semester !== dashSemester) return false;
        return true;
      }),
    [activeSubjects, effectiveDashDept, dashSemester]
  );

  const activeSubjectIds = useMemo(
    () => new Set(activeSubjects.map((s) => s.id)),
    [activeSubjects]
  );

  // Students only ever see Published or Coming Soon programs from Active subjects
  const visiblePrograms = useMemo(
    () =>
      store.programs.filter(
        (p) =>
          activeSubjectIds.has(p.subjectId) &&
          (p.status === 'Published' || p.status === 'Coming Soon')
      ),
    [store.programs, activeSubjectIds]
  );

  const publishedPrograms = useMemo(
    () => visiblePrograms.filter((p) => p.status === 'Published'),
    [visiblePrograms]
  );

  const userKey = currentUser?.id || 'guest-student';

  const completedIds = useMemo(
    () =>
      new Set(
        store.progress
          .filter((pr) => pr.studentId === userKey && pr.completionStatus)
          .map((pr) => pr.programId)
      ),
    [store.progress, userKey]
  );

  const bookmarkedIds = useMemo(
    () =>
      new Set(
        store.bookmarks
          .filter((bm) => bm.studentId === userKey)
          .map((bm) => bm.programId)
      ),
    [store.bookmarks, userKey]
  );

  const bookmarkedPrograms = useMemo(
    () => publishedPrograms.filter((p) => bookmarkedIds.has(p.id)),
    [publishedPrograms, bookmarkedIds]
  );

  const recentPrograms = useMemo(() => {
    const userViews = store.views
      .filter((v) => v.studentId === userKey)
      .sort((a, b) => b.viewedAt.localeCompare(a.viewedAt));
    const seen = new Set<string>();
    const list: Program[] = [];
    for (const v of userViews) {
      if (seen.has(v.programId)) continue;
      const prog = publishedPrograms.find((p) => p.id === v.programId);
      if (prog) {
        list.push(prog);
        seen.add(v.programId);
      }
      if (list.length >= 6) break;
    }
    return list;
  }, [store.views, userKey, publishedPrograms]);

  const subjectById = useMemo(() => {
    const map = new Map<string, Subject>();
    store.subjects.forEach((s) => map.set(s.id, s));
    return map;
  }, [store.subjects]);

  // Search filter lists
  const semesters = useMemo(
    () => Array.from(new Set(activeSubjects.map((s) => s.semester))).sort(),
    [activeSubjects]
  );
  const departments = useMemo(
    () =>
      Array.from(
        new Set([...(store.departments || []), ...activeSubjects.map((s) => s.department)])
      ).sort(),
    [store.departments, activeSubjects]
  );
  const languages = useMemo(
    () => Array.from(new Set(visiblePrograms.map((p) => p.programmingLanguage).filter(Boolean))).sort(),
    [visiblePrograms]
  );

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return visiblePrograms
      .filter((p) => {
        const subj = subjectById.get(p.subjectId);
        if (!subj) return false;
        if (filterSemester && subj.semester !== filterSemester) return false;
        if (filterDepartment && subj.department !== filterDepartment) return false;
        if (filterSubject && p.subjectId !== filterSubject) return false;
        if (filterLanguage && p.programmingLanguage !== filterLanguage) return false;
        if (filterStatus && p.status !== filterStatus) return false;

        if (!q) return true;
        return (
          subj.subjectName.toLowerCase().includes(q) ||
          subj.subjectCode.toLowerCase().includes(q) ||
          p.title.toLowerCase().includes(q) ||
          p.programmingLanguage.toLowerCase().includes(q) ||
          String(p.experimentNumber) === q ||
          `exp ${p.experimentNumber}`.includes(q) ||
          `program ${p.experimentNumber}`.includes(q)
        );
      })
      .sort((a, b) => a.experimentNumber - b.experimentNumber);
  }, [
    visiblePrograms,
    subjectById,
    searchQuery,
    filterSemester,
    filterDepartment,
    filterSubject,
    filterLanguage,
    filterStatus,
  ]);

  const selectedSubject = selectedSubjectId ? subjectById.get(selectedSubjectId) || null : null;
  const selectedProgram = selectedProgramId
    ? store.programs.find((p) => p.id === selectedProgramId) || null
    : null;

  const renderStatusIndicator = (program: Program) => {
    const done = completedIds.has(program.id);
    if (done && program.status === 'Published') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded">
          <CheckCircle2 className="w-3.5 h-3.5" />
          Completed
        </span>
      );
    }
    if (program.status === 'Published') {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded">
          <CheckCircle2 className="w-3.5 h-3.5" />
          Published
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 px-2 py-0.5 rounded">
        <Clock className="w-3.5 h-3.5" />
        Coming Soon
      </span>
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Workspace Header */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-950/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 no-print">
        <div className="max-w-7xl mx-auto px-6 py-3.5 flex items-center justify-between gap-6">
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={onNavigateHome}
              className="font-display text-lg font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              LabMate
            </button>

            <nav className="hidden md:flex items-center gap-5 text-sm font-medium">
              <button
                type="button"
                onClick={onNavigateDashboard}
                className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  subView === 'dashboard' || subView === 'subject'
                    ? 'text-blue-600 dark:text-blue-400 font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Student Dashboard
              </button>
              <button
                type="button"
                onClick={onNavigateSearch}
                className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  subView === 'search'
                    ? 'text-blue-600 dark:text-blue-400 font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Search Programs
              </button>
              {currentUser?.role === 'faculty' && (
                <button
                  type="button"
                  onClick={onOpenFacultyAdmin}
                  className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Faculty Admin
                </button>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onToggleDarkMode}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Toggle color theme"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {currentUser ? (
              <div className="flex items-center gap-2">
                <span className="hidden sm:inline text-xs font-medium text-slate-600 dark:text-slate-300 max-w-[140px] truncate">
                  {currentUser.name}
                </span>
                <button
                  type="button"
                  onClick={onLogout}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* PROGRAM LEARNING PAGE */}
        {subView === 'program' && selectedProgram && (() => {
          const subject = subjectById.get(selectedProgram.subjectId);
          // RBAC guard: students and non-owning faculty cannot view Draft or Coming Soon programs
          const isOwningFaculty =
            currentUser?.role === 'faculty' && subject?.createdBy === currentUser.id;
          if (!subject || (selectedProgram.status !== 'Published' && !isOwningFaculty)) {
            return (
              <div className="max-w-xl mx-auto px-6 py-20 text-center">
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8">
                  <Lock className="w-8 h-8 text-amber-600 mx-auto mb-3" />
                  <h1 className="font-display text-xl font-bold mb-2">Program Not Yet Published</h1>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
                    This experiment is currently marked {selectedProgram.status}. Check back once
                    your faculty instructor publishes it.
                  </p>
                  <button
                    type="button"
                    onClick={onNavigateDashboard}
                    className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
                  >
                    Return to Dashboard
                  </button>
                </div>
              </div>
            );
          }

          const siblings = store.programs
            .filter((p) => p.subjectId === selectedProgram.subjectId && p.status === 'Published')
            .sort((a, b) => a.experimentNumber - b.experimentNumber);
          const idx = siblings.findIndex((p) => p.id === selectedProgram.id);
          const prevProgram = idx > 0 ? siblings[idx - 1] : null;
          const nextProgram = idx >= 0 && idx + 1 < siblings.length ? siblings[idx + 1] : null;

          return (
            <ProgramLearningView
              program={selectedProgram}
              subject={subject}
              isCompleted={completedIds.has(selectedProgram.id)}
              isBookmarked={bookmarkedIds.has(selectedProgram.id)}
              prevProgram={prevProgram}
              nextProgram={nextProgram}
              onBackToSubject={() => onOpenSubject(subject.id)}
              onOpenProgram={onOpenProgram}
              onToggleComplete={() => onToggleComplete(selectedProgram.id)}
              onToggleBookmark={() => onToggleBookmark(selectedProgram.id)}
            />
          );
        })()}

        {/* SUBJECT DETAIL PAGE */}
        {subView === 'subject' && selectedSubject && (() => {
          const subjectExperiments = visiblePrograms
            .filter((p) => p.subjectId === selectedSubject.id)
            .sort((a, b) => a.experimentNumber - b.experimentNumber);
          const publishedCount = subjectExperiments.filter((p) => p.status === 'Published').length;
          const doneCount = subjectExperiments.filter(
            (p) => p.status === 'Published' && completedIds.has(p.id)
          ).length;

          return (
            <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">
              <button
                type="button"
                onClick={onNavigateDashboard}
                className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Student Dashboard
              </button>

              <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 lg:p-7">
                <div className="text-xs text-slate-500 dark:text-slate-400 mb-2 flex items-center gap-2 flex-wrap">
                  <span className="font-mono-code font-semibold text-blue-600 dark:text-blue-400">
                    {selectedSubject.subjectCode}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedSubject.semester}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedSubject.department}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedSubject.academicYear}</span>
                </div>
                <h1 className="font-display text-2xl lg:text-3xl font-bold text-slate-900 dark:text-white mb-2">
                  {selectedSubject.subjectName}
                </h1>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl mb-5">
                  {selectedSubject.description}
                </p>

                <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-slate-600 dark:text-slate-400 pt-4 border-t border-slate-100 dark:border-slate-800 tabular-nums">
                  <span>{publishedCount} Published</span>
                  <span>{subjectExperiments.length - publishedCount} Coming Soon</span>
                  <span>{subjectExperiments.length} Total Experiments</span>
                  <span className="text-blue-600 dark:text-blue-400 font-semibold">
                    {doneCount}/{publishedCount} Completed
                  </span>
                </div>
              </section>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {subjectExperiments.map((program) => {
                  const isPublished = program.status === 'Published';
                  const isBookmarked = bookmarkedIds.has(program.id);

                  return (
                    <article
                      key={program.id}
                      className={`bg-white dark:bg-slate-900 border rounded-xl p-5 flex flex-col transition-colors ${
                        isPublished
                          ? 'border-slate-200 dark:border-slate-800 hover:border-blue-500/70'
                          : 'border-slate-200/80 dark:border-slate-800/70 opacity-85'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="text-xs font-display font-bold text-blue-600 dark:text-blue-400 tabular-nums">
                          Program {program.experimentNumber}
                        </span>
                        {renderStatusIndicator(program)}
                      </div>

                      <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mb-2">
                        {program.title}
                      </h2>
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed flex-1 mb-4">
                        {program.aim}
                      </p>

                      <div className="pt-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono-code">
                          <span>{program.programmingLanguage}</span>
                          {isBookmarked && (
                            <Bookmark className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 fill-current" />
                          )}
                        </div>

                        {isPublished ? (
                          <button
                            type="button"
                            onClick={() => onOpenProgram(program.id)}
                            className="px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            Learn Program
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 dark:text-slate-500">
                            <Lock className="w-3.5 h-3.5" />
                            Locked
                          </span>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* SEARCH & FILTERS PAGE */}
        {subView === 'search' && (
          <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">
            <div>
              <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white mb-1">
                Search Lab Programs
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Search by subject name, code, program title, experiment number, or programming
                language.
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search e.g. Binary Search, CS301L, Python, Merge Sort, or experiment number 3..."
                  className="w-full pl-10 pr-4 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    Semester
                  </label>
                  <select
                    value={filterSemester}
                    onChange={(e) => setFilterSemester(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  >
                    <option value="">All Semesters</option>
                    {semesters.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    Department
                  </label>
                  <select
                    value={filterDepartment}
                    onChange={(e) => setFilterDepartment(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  >
                    <option value="">All Departments</option>
                    {departments.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    Subject
                  </label>
                  <select
                    value={filterSubject}
                    onChange={(e) => setFilterSubject(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  >
                    <option value="">All Subjects</option>
                    {activeSubjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.subjectCode} — {s.subjectName}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    Language
                  </label>
                  <select
                    value={filterLanguage}
                    onChange={(e) => setFilterLanguage(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  >
                    <option value="">All Languages</option>
                    {languages.map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    Status
                  </label>
                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  >
                    <option value="">All Visible</option>
                    <option value="Published">Published</option>
                    <option value="Coming Soon">Coming Soon</option>
                  </select>
                </div>
              </div>

              {(searchQuery ||
                filterSemester ||
                filterDepartment ||
                filterSubject ||
                filterLanguage ||
                filterStatus) && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setFilterSemester('');
                      setFilterDepartment('');
                      setFilterSubject('');
                      setFilterLanguage('');
                      setFilterStatus('');
                    }}
                    className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    Clear all filters
                  </button>
                </div>
              )}
            </div>

            <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              Showing {searchResults.length} matching program(s)
            </div>

            {searchResults.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {searchResults.map((program) => {
                  const subj = subjectById.get(program.subjectId);
                  return (
                    <article
                      key={program.id}
                      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col"
                    >
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <span className="text-xs text-slate-500 dark:text-slate-400 font-mono-code tabular-nums">
                          {subj?.subjectCode} · Exp {program.experimentNumber}
                        </span>
                        {renderStatusIndicator(program)}
                      </div>
                      <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mb-2">
                        {program.title}
                      </h2>
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed flex-1 mb-4">
                        {program.aim}
                      </p>
                      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                        <span className="text-xs font-mono-code text-slate-500 dark:text-slate-400">
                          {program.programmingLanguage}
                        </span>
                        {program.status === 'Published' ? (
                          <button
                            type="button"
                            onClick={() => onOpenProgram(program.id)}
                            className="px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
                          >
                            Open Guide
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">Coming Soon</span>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center text-sm text-slate-500 dark:text-slate-400">
                No experiments match your search or filter criteria.
              </div>
            )}
          </div>
        )}

        {/* STUDENT DASHBOARD OVERVIEW */}
        {subView === 'dashboard' && (
          <div className="max-w-7xl mx-auto px-6 py-8 space-y-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="text-xs font-semibold text-blue-600 dark:text-blue-400 mb-1">
                  {currentUser?.role === 'student'
                    ? `${currentUser.department}${currentUser.semester ? ` · ${currentUser.semester}` : ''}`
                    : 'College Laboratory Portal'}
                </div>
                <h1 className="font-display text-2xl lg:text-3xl font-bold text-slate-900 dark:text-white mb-1">
                  {currentUser ? `Welcome back, ${currentUser.name}` : 'Student Learning Dashboard'}
                </h1>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {effectiveDashDept
                    ? `Showing laboratory subjects for ${effectiveDashDept}. Switch departments or browse all anytime.`
                    : 'Browsing active laboratory subjects across all college departments.'}
                </p>
              </div>
              <button
                type="button"
                onClick={onNavigateSearch}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-blue-500 transition-colors cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" />
                Search All Programs
              </button>
            </div>

            {/* Department & Semester Selector Bar */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    Department / Branch
                  </label>
                  <select
                    value={browsingAllDepts ? '' : dashDept || studentDefaultDept}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (!val) {
                        setBrowsingAllDepts(true);
                        setDashDept('');
                      } else {
                        setBrowsingAllDepts(false);
                        setDashDept(val);
                      }
                    }}
                    className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  >
                    <option value="">All Departments</option>
                    {departments.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                    Filter by Semester
                  </label>
                  <select
                    value={dashSemester}
                    onChange={(e) => setDashSemester(e.target.value)}
                    className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  >
                    <option value="">All Semesters</option>
                    {semesters.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {studentDefaultDept && (browsingAllDepts || effectiveDashDept !== studentDefaultDept) && (
                  <button
                    type="button"
                    onClick={() => {
                      setBrowsingAllDepts(false);
                      setDashDept(studentDefaultDept);
                    }}
                    className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 cursor-pointer"
                  >
                    My Department ({studentDefaultDept})
                  </button>
                )}
                {!browsingAllDepts && (
                  <button
                    type="button"
                    onClick={() => {
                      setBrowsingAllDepts(true);
                      setDashDept('');
                    }}
                    className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer"
                  >
                    Browse Other Departments
                  </button>
                )}
              </div>
            </div>

            {/* KPI Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                  {effectiveDashDept ? `${effectiveDashDept} Subjects` : 'Available Subjects'}
                </div>
                <div className="font-display text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                  {dashboardSubjects.length}
                </div>
              </div>
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Published Experiments
                </div>
                <div className="font-display text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                  {
                    publishedPrograms.filter((p) =>
                      dashboardSubjects.some((s) => s.id === p.subjectId)
                    ).length
                  }
                </div>
              </div>
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Completed Programs
                </div>
                <div className="font-display text-3xl font-bold text-blue-600 dark:text-blue-400 tabular-nums">
                  {completedIds.size}
                </div>
              </div>
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Bookmarked Programs
                </div>
                <div className="font-display text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                  {bookmarkedPrograms.length}
                </div>
              </div>
            </div>

            {/* Available Subjects */}
            <section>
              <div className="flex items-center justify-between gap-3 mb-4">
                <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                  {effectiveDashDept ? `${effectiveDashDept} Lab Subjects` : 'All Department Lab Subjects'}
                </h2>
                <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {dashboardSubjects.length} subject(s)
                </span>
              </div>
              {dashboardSubjects.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {dashboardSubjects.map((subject) => {
                    const subProgs = visiblePrograms.filter((p) => p.subjectId === subject.id);
                    const pubCount = subProgs.filter((p) => p.status === 'Published').length;
                    const doneCount = subProgs.filter(
                      (p) => p.status === 'Published' && completedIds.has(p.id)
                    ).length;
                    const pct = pubCount > 0 ? Math.round((doneCount / pubCount) * 100) : 0;

                    return (
                      <article
                        key={subject.id}
                        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col hover:border-blue-500/70 transition-colors"
                      >
                        {subject.imageUrl && (
                          <div className="h-36 w-full bg-slate-100 dark:bg-slate-800 overflow-hidden border-b border-slate-200 dark:border-slate-800">
                            <img
                              src={subject.imageUrl}
                              alt={subject.subjectName}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          </div>
                        )}
                        <div className="p-5 flex flex-col flex-1">
                          <div className="text-xs text-slate-500 dark:text-slate-400 mb-1.5 flex items-center gap-1.5 flex-wrap">
                            <span className="font-mono-code font-semibold text-blue-600 dark:text-blue-400">
                              {subject.subjectCode}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{subject.department}</span>
                            <span aria-hidden="true">·</span>
                            <span>{subject.semester}</span>
                          </div>

                          <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white mb-2">
                            {subject.subjectName}
                          </h3>
                          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed flex-1 mb-4">
                            {subject.description}
                          </p>

                          <div className="mb-4">
                            <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400 mb-1 tabular-nums">
                              <span>
                                {pubCount} published · {subProgs.length} total experiments
                              </span>
                              <span className="font-semibold text-blue-600 dark:text-blue-400">
                                {pct}% done
                              </span>
                            </div>
                            <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-blue-600 rounded-full transition-all"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => onOpenSubject(subject.id)}
                            className="w-full py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer"
                          >
                            View Subject
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center">
                  <p className="text-sm text-slate-600 dark:text-slate-400 mb-3">
                    No active subjects found for the selected department and semester filter.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setBrowsingAllDepts(true);
                      setDashDept('');
                      setDashSemester('');
                    }}
                    className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
                  >
                    Browse All Departments
                  </button>
                </div>
              )}
            </section>

            {/* Recently Accessed, Bookmarks & Notifications */}
            <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mb-4">
                  Recently Accessed
                </h2>
                {recentPrograms.length > 0 ? (
                  <div className="space-y-2.5">
                    {recentPrograms.map((prog) => {
                      const subj = subjectById.get(prog.subjectId);
                      return (
                        <button
                          key={prog.id}
                          type="button"
                          onClick={() => onOpenProgram(prog.id)}
                          className="w-full text-left p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 hover:border-blue-500/60 transition-colors cursor-pointer"
                        >
                          <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                            Exp {prog.experimentNumber}: {prog.title}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 font-mono-code">
                            {subj?.subjectCode} · {prog.programmingLanguage}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Open any published lab program to build your recent study history.
                  </p>
                )}
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mb-4">
                  Bookmarked Programs
                </h2>
                {bookmarkedPrograms.length > 0 ? (
                  <div className="space-y-2.5">
                    {bookmarkedPrograms.map((prog) => {
                      const subj = subjectById.get(prog.subjectId);
                      return (
                        <button
                          key={prog.id}
                          type="button"
                          onClick={() => onOpenProgram(prog.id)}
                          className="w-full text-left p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 hover:border-blue-500/60 transition-colors cursor-pointer"
                        >
                          <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                            Exp {prog.experimentNumber}: {prog.title}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            {subj?.subjectName}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Bookmark experiments from any program page for fast pre-exam revision.
                  </p>
                )}
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                <div className="flex items-center gap-2 mb-4">
                  <Bell className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    Published Notifications
                  </h2>
                </div>
                {store.notifications.length > 0 ? (
                  <div className="space-y-3">
                    {store.notifications.slice(0, 5).map((note) => (
                      <div
                        key={note.id}
                        className="pb-3 border-b border-slate-100 dark:border-slate-800 last:border-0 last:pb-0"
                      >
                        <div className="text-xs font-semibold text-slate-900 dark:text-white">
                          {note.title}
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                          {note.message}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Notifications appear here whenever faculty publish new lab experiments.
                  </p>
                )}
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
};
