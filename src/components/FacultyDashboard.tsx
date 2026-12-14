import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Building2,
  Code2,
  Eye,
  FilePlus2,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  Moon,
  Pencil,
  Plus,
  RotateCw,
  Sparkles,
  Sun,
  Trash2,
  UserCog,
  X,
} from 'lucide-react';
import {
  DEFAULT_DEPARTMENTS,
  DSA_BANNER_URL,
  SEMESTER_OPTIONS,
  SYSTEMS_BANNER_URL,
} from '../data/seedData';
import {
  LabMateStore,
  Program,
  ProgramExplanation,
  ProgramStatus,
  Subject,
  SubjectStatus,
  User,
  VivaQuestion,
} from '../types/labmate';

type AdminTab =
  | 'dashboard'
  | 'subjects'
  | 'subject-form'
  | 'programs'
  | 'program-form'
  | 'explanations'
  | 'departments'
  | 'activity'
  | 'profile';

interface FacultyDashboardProps {
  store: LabMateStore;
  facultyUser: User;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onPreviewStudentPortal: () => void;
  onPreviewProgram: (programId: string) => void;
  onAddDepartment: (name: string) => void;
  onSaveSubject: (subject: Subject, isEdit: boolean) => void;
  onDeleteSubject: (subjectId: string) => void;
  onSaveProgram: (program: Program, isEdit: boolean) => void;
  onDeleteProgram: (programId: string) => void;
  onQuickProgramStatus: (programId: string, status: ProgramStatus) => void;
  onSaveExplanations: (programId: string, explanations: ProgramExplanation[]) => void;
  onUpdateProfile: (updates: Partial<User>) => void;
  onLogout: () => void;
}

export const FacultyDashboard: React.FC<FacultyDashboardProps> = ({
  store,
  facultyUser,
  darkMode,
  onToggleDarkMode,
  onPreviewStudentPortal,
  onPreviewProgram,
  onAddDepartment,
  onSaveSubject,
  onDeleteSubject,
  onSaveProgram,
  onDeleteProgram,
  onQuickProgramStatus,
  onSaveExplanations,
  onUpdateProfile,
  onLogout,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState<string>('');

  // Strict faculty ownership scoping
  const mySubjects = useMemo(
    () => store.subjects.filter((s) => s.createdBy === facultyUser.id),
    [store.subjects, facultyUser.id]
  );

  const mySubjectIds = useMemo(() => new Set(mySubjects.map((s) => s.id)), [mySubjects]);

  const myPrograms = useMemo(
    () => store.programs.filter((p) => mySubjectIds.has(p.subjectId)),
    [store.programs, mySubjectIds]
  );

  const myProgramIds = useMemo(() => new Set(myPrograms.map((p) => p.id)), [myPrograms]);

  const myViews = useMemo(
    () => store.views.filter((v) => myProgramIds.has(v.programId)),
    [store.views, myProgramIds]
  );

  const myProgress = useMemo(
    () => store.progress.filter((pr) => myProgramIds.has(pr.programId)),
    [store.progress, myProgramIds]
  );

  const myBookmarks = useMemo(
    () => store.bookmarks.filter((bm) => myProgramIds.has(bm.programId)),
    [store.bookmarks, myProgramIds]
  );

  const deptOptions = store.departments?.length ? store.departments : DEFAULT_DEPARTMENTS;

  // Department manager form state
  const [newDeptName, setNewDeptName] = useState('');

  // Subject form state
  const [editingSubjectId, setEditingSubjectId] = useState<string | null>(null);
  const [subjName, setSubjName] = useState('');
  const [subjCode, setSubjCode] = useState('');
  const [subjSemester, setSubjSemester] = useState('Semester 4');
  const [subjDept, setSubjDept] = useState(facultyUser.department || 'CSE');
  const [subjYear, setSubjYear] = useState('2026-2027');
  const [subjDesc, setSubjDesc] = useState('');
  const [subjImage, setSubjImage] = useState(SYSTEMS_BANNER_URL);
  const [subjStatus, setSubjStatus] = useState<SubjectStatus>('Active');

  // Program filters & form state
  const [progFilterSubject, setProgFilterSubject] = useState('');
  const [progFilterStatus, setProgFilterStatus] = useState('');
  const [editingProgramId, setEditingProgramId] = useState<string | null>(null);
  const [pSubjectId, setPSubjectId] = useState(mySubjects[0]?.id || '');
  const [pExpNum, setPExpNum] = useState(1);
  const [pTitle, setPTitle] = useState('');
  const [pAim, setPAim] = useState('');
  const [pProblem, setPProblem] = useState('');
  const [pAlgorithm, setPAlgorithm] = useState('');
  const [pCode, setPCode] = useState('');
  const [pLang, setPLang] = useState('C');
  const [pSampleInput, setPSampleInput] = useState('');
  const [pOutput, setPOutput] = useState('');
  const [pTimeComp, setPTimeComp] = useState('O(n)');
  const [pSpaceComp, setPSpaceComp] = useState('O(1)');
  const [pTimeReason, setPTimeReason] = useState('');
  const [pSpaceReason, setPSpaceReason] = useState('');
  const [pCompExp, setPCompExp] = useState('');
  const [pVarsFuncs, setPVarsFuncs] = useState('');
  const [pLoopsConds, setPLoopsConds] = useState('');
  const [pWalkthrough, setPWalkthrough] = useState('');
  const [pVivaQuestions, setPVivaQuestions] = useState<VivaQuestion[]>([]);
  const [pInlineExplanations, setPInlineExplanations] = useState<ProgramExplanation[]>([]);
  const [pNotes, setPNotes] = useState('');
  const [pStatus, setPStatus] = useState<ProgramStatus>('Draft');
  const [pRefPdfName, setPRefPdfName] = useState<string | undefined>(undefined);
  const [pRefPdfData, setPRefPdfData] = useState<string | undefined>(undefined);
  const [pDiagramUrl, setPDiagramUrl] = useState<string | undefined>(undefined);

  // AI Explanation UI feedback state (calls Flask /admin/ai/generate, preserves existing on error)
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMessage, setAiMessage] = useState<{ kind: 'error' | 'success' | 'info'; text: string } | null>(null);
  const [confirmRegenPending, setConfirmRegenPending] = useState(false);

  // Line-by-line Explanation editor state
  const [expProgramId, setExpProgramId] = useState<string | null>(null);
  const [expStart, setExpStart] = useState(1);
  const [expEnd, setExpEnd] = useState(1);
  const [expText, setExpText] = useState('');
  const [pickingEndLine, setPickingEndLine] = useState(false);

  // Profile form state
  const [profName, setProfName] = useState(facultyUser.name);
  const [profDept, setProfDept] = useState(facultyUser.department);
  const [profDesignation, setProfDesignation] = useState(
    facultyUser.designation || 'Assistant Professor'
  );
  const [profBio, setProfBio] = useState(facultyUser.bio || '');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2800);
  };

  const subjectMap = useMemo(() => {
    const m = new Map<string, Subject>();
    mySubjects.forEach((s) => m.set(s.id, s));
    return m;
  }, [mySubjects]);

  const stats = useMemo(
    () => ({
      totalSubjects: mySubjects.length,
      totalPrograms: myPrograms.length,
      published: myPrograms.filter((p) => p.status === 'Published').length,
      draft: myPrograms.filter((p) => p.status === 'Draft').length,
      comingSoon: myPrograms.filter((p) => p.status === 'Coming Soon').length,
    }),
    [mySubjects, myPrograms]
  );

  const filteredPrograms = useMemo(() => {
    return myPrograms
      .filter((p) => {
        if (progFilterSubject && p.subjectId !== progFilterSubject) return false;
        if (progFilterStatus && p.status !== progFilterStatus) return false;
        return true;
      })
      .sort((a, b) => a.experimentNumber - b.experimentNumber);
  }, [myPrograms, progFilterSubject, progFilterStatus]);

  const openNewSubjectForm = () => {
    setEditingSubjectId(null);
    setSubjName('');
    setSubjCode('');
    setSubjSemester('Semester 4');
    setSubjDept(facultyUser.department || deptOptions[0] || 'CSE');
    setSubjYear('2026-2027');
    setSubjDesc('');
    setSubjImage(SYSTEMS_BANNER_URL);
    setSubjStatus('Active');
    setActiveTab('subject-form');
  };

  const openEditSubjectForm = (s: Subject) => {
    setEditingSubjectId(s.id);
    setSubjName(s.subjectName);
    setSubjCode(s.subjectCode);
    setSubjSemester(s.semester);
    setSubjDept(s.department);
    setSubjYear(s.academicYear);
    setSubjDesc(s.description);
    setSubjImage(s.imageUrl || SYSTEMS_BANNER_URL);
    setSubjStatus(s.status);
    setActiveTab('subject-form');
  };

  const handleSubjectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjName.trim() || !subjCode.trim()) return;
    const existing = editingSubjectId ? subjectMap.get(editingSubjectId) : null;
    const payload: Subject = {
      id: existing ? existing.id : `subj-${Date.now()}`,
      subjectName: subjName.trim(),
      subjectCode: subjCode.trim().toUpperCase(),
      semester: subjSemester.trim(),
      department: subjDept.trim() || facultyUser.department,
      academicYear: subjYear.trim(),
      description: subjDesc.trim(),
      imageUrl: subjImage || undefined,
      status: subjStatus,
      createdBy: existing ? existing.createdBy : facultyUser.id,
      createdAt: existing ? existing.createdAt : new Date().toISOString(),
    };
    onSaveSubject(payload, Boolean(existing));
    showToast(existing ? 'Subject updated.' : 'New subject created.');
    setActiveTab('subjects');
  };

  const openNewProgramForm = () => {
    if (mySubjects.length === 0) {
      showToast('Create one of your own subjects before adding a lab program.');
      openNewSubjectForm();
      return;
    }
    const defaultSubj = mySubjects[0]?.id || '';
    const existingNums = myPrograms
      .filter((p) => p.subjectId === defaultSubj)
      .map((p) => p.experimentNumber);
    const nextNum = existingNums.length ? Math.max(...existingNums) + 1 : 1;

    setEditingProgramId(null);
    setPSubjectId(defaultSubj);
    setPExpNum(nextNum);
    setPTitle('');
    setPAim('');
    setPProblem('');
    setPAlgorithm('');
    setPCode('');
    setPLang('C');
    setPSampleInput('');
    setPOutput('');
    setPTimeComp('O(n)');
    setPSpaceComp('O(1)');
    setPTimeReason('');
    setPSpaceReason('');
    setPCompExp('');
    setPVarsFuncs('');
    setPLoopsConds('');
    setPWalkthrough('');
    setPVivaQuestions([]);
    setPInlineExplanations([]);
    setPNotes('');
    setPStatus('Draft');
    setPRefPdfName(undefined);
    setPRefPdfData(undefined);
    setPDiagramUrl(undefined);
    setAiMessage(null);
    setConfirmRegenPending(false);
    setActiveTab('program-form');
  };

  const openEditProgramForm = (p: Program) => {
    setEditingProgramId(p.id);
    setPSubjectId(p.subjectId);
    setPExpNum(p.experimentNumber);
    setPTitle(p.title);
    setPAim(p.aim);
    setPProblem(p.problemStatement);
    setPAlgorithm(p.algorithm);
    setPCode(p.sourceCode);
    setPLang(p.programmingLanguage);
    setPSampleInput(p.sampleInput || '');
    setPOutput(p.expectedOutput);
    setPTimeComp(p.timeComplexity);
    setPSpaceComp(p.spaceComplexity);
    setPTimeReason(p.timeComplexityReasoning || '');
    setPSpaceReason(p.spaceComplexityReasoning || '');
    setPCompExp(p.complexityExplanation);
    setPVarsFuncs(p.variablesAndFunctions || '');
    setPLoopsConds(p.loopsAndConditions || '');
    setPWalkthrough(p.executionWalkthrough || '');
    setPVivaQuestions(p.vivaQuestions || []);
    setPInlineExplanations(p.explanations || []);
    setPNotes(p.additionalNotes);
    setPStatus(p.status);
    setPRefPdfName(p.referenceFileName);
    setPRefPdfData(p.referenceFileDataUrl);
    setPDiagramUrl(p.programImageUrl);
    setAiMessage(null);
    setConfirmRegenPending(false);
    setActiveTab('program-form');
  };

  const saveProgramWithAction = (action: 'save_draft' | 'publish' | 'preview') => {
    if (!pSubjectId || !pTitle.trim() || !pAim.trim()) {
      showToast('Please select a subject and enter Program Title and Aim.');
      return;
    }
    const existing = editingProgramId
      ? myPrograms.find((p) => p.id === editingProgramId) || null
      : null;
    const now = new Date().toISOString();
    const progId = existing ? existing.id : `prog-${Date.now()}`;

    const finalStatus: ProgramStatus =
      action === 'save_draft' ? 'Draft' : action === 'publish' ? 'Published' : pStatus;

    const normalizedExplanations: ProgramExplanation[] = pInlineExplanations
      .filter((item) => item.explanation.trim().length > 0)
      .map((item, idx) => ({
        ...item,
        programId: progId,
        startLine: Math.max(1, Number(item.startLine) || 1),
        endLine: Math.max(Math.max(1, Number(item.startLine) || 1), Number(item.endLine) || 1),
        explanation: item.explanation.trim(),
        sequenceNumber: idx + 1,
      }));

    const payload: Program = {
      id: progId,
      subjectId: pSubjectId,
      experimentNumber: Math.max(1, Number(pExpNum) || 1),
      title: pTitle.trim(),
      aim: pAim.trim(),
      problemStatement: pProblem.trim() || pAim.trim(),
      algorithm: pAlgorithm.trim() || 'Step-by-step algorithm pending.',
      sourceCode: pCode,
      programmingLanguage: pLang.trim() || 'C',
      sampleInput: pSampleInput,
      expectedOutput: pOutput,
      timeComplexity: pTimeComp.trim() || 'O(n)',
      spaceComplexity: pSpaceComp.trim() || 'O(1)',
      timeComplexityReasoning: pTimeReason.trim(),
      spaceComplexityReasoning: pSpaceReason.trim(),
      complexityExplanation: pCompExp.trim() || pTimeReason.trim(),
      variablesAndFunctions: pVarsFuncs.trim(),
      loopsAndConditions: pLoopsConds.trim(),
      executionWalkthrough: pWalkthrough.trim(),
      vivaQuestions: pVivaQuestions,
      additionalNotes: pNotes.trim(),
      referenceFileName: pRefPdfName,
      referenceFileDataUrl: pRefPdfData,
      programImageUrl: pDiagramUrl,
      status: finalStatus,
      explanations: normalizedExplanations,
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now,
    };

    onSaveProgram(payload, Boolean(existing));
    if (action === 'preview') {
      onPreviewProgram(progId);
      return;
    }
    showToast(
      action === 'publish'
        ? 'Program published to students.'
        : 'Program saved as Draft.'
    );
    setActiveTab('programs');
  };

  const handleProgramSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveProgramWithAction(pStatus === 'Published' ? 'publish' : 'save_draft');
  };

  const triggerAiGenerate = async (isRegenerate: boolean) => {
    if (!pCode.trim()) {
      setAiMessage({
        kind: 'error',
        text: 'Paste source code first before requesting an AI explanation.',
      });
      return;
    }
    if (isRegenerate && pInlineExplanations.length > 0 && !confirmRegenPending) {
      setConfirmRegenPending(true);
      setAiMessage({
        kind: 'info',
        text: 'Regenerating will replace the current draft line explanations in the editor. Click Confirm Regenerate to proceed.',
      });
      return;
    }
    setConfirmRegenPending(false);
    setAiLoading(true);
    setAiMessage({
      kind: 'info',
      text: 'Contacting Python Flask backend (/admin/ai/generate) for Gemini explanation...',
    });

    try {
      const resp = await fetch('/admin/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: pTitle,
          programming_language: pLang,
          source_code: pCode,
        }),
      });
      const contentType = resp.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error(
          'Live Gemini generation runs on the Python Flask server (run `python app.py` inside /labmate with GEMINI_API_KEY configured). Your existing explanations remain untouched.'
        );
      }
      const result = await resp.json();
      if (!resp.ok || !result.ok) {
        throw new Error(result.error || 'AI explanation request failed.');
      }
      const d = result.data;
      if (d.aim) setPAim(d.aim);
      if (d.problem_statement) setPProblem(d.problem_statement);
      if (typeof d.algorithm === 'string' && d.algorithm) setPAlgorithm(d.algorithm);
      else if (Array.isArray(d.algorithm_steps)) setPAlgorithm(d.algorithm_steps.join('\n'));
      if (d.variables_and_functions) setPVarsFuncs(d.variables_and_functions);
      if (d.loops_and_conditions) setPLoopsConds(d.loops_and_conditions);
      if (d.execution_walkthrough) setPWalkthrough(d.execution_walkthrough);
      if (d.sample_input) setPSampleInput(d.sample_input);
      if (d.expected_output) setPOutput(d.expected_output);
      if (d.time_complexity) setPTimeComp(d.time_complexity);
      if (d.time_complexity_reasoning) setPTimeReason(d.time_complexity_reasoning);
      if (d.space_complexity) setPSpaceComp(d.space_complexity);
      if (d.space_complexity_reasoning) setPSpaceReason(d.space_complexity_reasoning);
      if (Array.isArray(d.viva_questions)) setPVivaQuestions(d.viva_questions);
      if (Array.isArray(d.line_explanations)) {
        setPInlineExplanations(
          d.line_explanations.map(
            (item: { start_line: number; end_line: number; explanation: string }, idx: number) => ({
              id: `ai-exp-${Date.now()}-${idx}`,
              programId: editingProgramId || 'draft',
              startLine: item.start_line,
              endLine: item.end_line,
              explanation: item.explanation,
              sequenceNumber: idx + 1,
            })
          )
        );
      }
      setAiMessage({
        kind: 'success',
        text: 'AI explanation generated. Review and edit any line below before saving or publishing.',
      });
    } catch (err) {
      setAiMessage({
        kind: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Unable to reach Python Flask AI endpoint. Existing explanations were preserved.',
      });
    } finally {
      setAiLoading(false);
    }
  };

  const handleFileUpload = (
    file: File | undefined,
    kind: 'pdf' | 'image',
    onLoaded: (name: string, dataUrl: string) => void
  ) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      showToast('File must be under 5 MB.');
      return;
    }
    if (kind === 'pdf' && file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      showToast('Please select a valid PDF document.');
      return;
    }
    if (kind === 'image' && !file.type.startsWith('image/')) {
      showToast('Please select a valid PNG, JPG, or WEBP image.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onLoaded(file.name, reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const expProgram = expProgramId
    ? myPrograms.find((p) => p.id === expProgramId) || null
    : null;

  const handleAddExplanation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!expProgram || !expText.trim()) return;
    const start = Math.max(1, expStart);
    const end = Math.max(start, expEnd);
    const nextList: ProgramExplanation[] = [
      ...expProgram.explanations,
      {
        id: `exp-${Date.now()}`,
        programId: expProgram.id,
        startLine: start,
        endLine: end,
        explanation: expText.trim(),
        sequenceNumber: expProgram.explanations.length + 1,
      },
    ];
    onSaveExplanations(expProgram.id, nextList);
    setExpText('');
    setExpStart(end + 1);
    setExpEnd(end + 1);
    setPickingEndLine(false);
    showToast('Line explanation added.');
  };

  const handleDeleteExplanation = (expId: string) => {
    if (!expProgram) return;
    const nextList = expProgram.explanations
      .filter((x) => x.id !== expId)
      .map((item, idx) => ({ ...item, sequenceNumber: idx + 1 }));
    onSaveExplanations(expProgram.id, nextList);
    showToast('Line explanation removed.');
  };

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ReactNode; action: () => void }> = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: <LayoutDashboard className="w-4 h-4" />,
      action: () => setActiveTab('dashboard'),
    },
    {
      id: 'subjects',
      label: 'My Subjects',
      icon: <BookOpen className="w-4 h-4" />,
      action: () => setActiveTab('subjects'),
    },
    {
      id: 'programs',
      label: 'My Programs',
      icon: <Code2 className="w-4 h-4" />,
      action: () => setActiveTab('programs'),
    },
    {
      id: 'program-form',
      label: 'Add New Program',
      icon: <FilePlus2 className="w-4 h-4" />,
      action: openNewProgramForm,
    },
    {
      id: 'departments',
      label: 'Departments',
      icon: <Building2 className="w-4 h-4" />,
      action: () => setActiveTab('departments'),
    },
    {
      id: 'activity',
      label: 'Student Activity',
      icon: <BarChart3 className="w-4 h-4" />,
      action: () => setActiveTab('activity'),
    },
    {
      id: 'profile',
      label: 'Profile',
      icon: <UserCog className="w-4 h-4" />,
      action: () => setActiveTab('profile'),
    },
  ];

  // Activity computations strictly scoped to this faculty member's owned programs
  const viewCountsByProgram = useMemo(() => {
    const counts = new Map<string, number>();
    myViews.forEach((v) => counts.set(v.programId, (counts.get(v.programId) || 0) + 1));
    return myPrograms
      .map((p) => ({ program: p, views: counts.get(p.id) || 0 }))
      .sort((a, b) => b.views - a.views)
      .slice(0, 8);
  }, [myViews, myPrograms]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 px-5 py-3.5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
            aria-label="Toggle sidebar"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
          <span className="font-display text-lg font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
            LabMate
          </span>
          <span className="hidden sm:inline text-xs text-slate-400">·</span>
          <span className="hidden sm:inline text-xs font-medium text-slate-500 dark:text-slate-400">
            Faculty Administration
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onPreviewStudentPortal}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            Student View
          </button>
          <button
            type="button"
            onClick={onToggleDarkMode}
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Toggle theme"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      <div className="flex flex-1 relative">
        {/* Sidebar */}
        <aside
          className={`${
            mobileMenuOpen ? 'block fixed inset-y-14 left-0 z-20 shadow-xl' : 'hidden'
          } lg:block lg:static w-64 shrink-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between`}
        >
          <div className="space-y-1">
            {navItems.map((item) => {
              const isActive =
                activeTab === item.id ||
                (item.id === 'subjects' && activeTab === 'subject-form') ||
                (item.id === 'programs' && activeTab === 'explanations');

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    item.action();
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 font-semibold'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="pt-4 mt-6 border-t border-slate-200 dark:border-slate-800">
            <div className="px-3 mb-3">
              <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                {facultyUser.name}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {facultyUser.department}
              </div>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          </div>
        </aside>

        {/* Main Viewport */}
        <main className="flex-1 p-6 lg:p-8 overflow-x-hidden">
          {toast && (
            <div className="mb-5 px-4 py-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
              {toast}
            </div>
          )}

          {/* 1. DASHBOARD OVERVIEW */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                    Faculty Dashboard
                  </h1>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Manage subjects, lab experiments, line-by-line guides, and student publishing.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={openNewSubjectForm}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:border-blue-500 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    New Subject
                  </button>
                  <button
                    type="button"
                    onClick={openNewProgramForm}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add New Program
                  </button>
                </div>
              </div>

              {/* 5 Overview Stat Cards (Scoped to this Faculty) */}
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
                  <div className="text-xs text-slate-500 dark:text-slate-400">My Subjects</div>
                  <div className="font-display text-2xl font-bold mt-1 tabular-nums">
                    {stats.totalSubjects}
                  </div>
                </div>
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
                  <div className="text-xs text-slate-500 dark:text-slate-400">My Programs</div>
                  <div className="font-display text-2xl font-bold mt-1 tabular-nums">
                    {stats.totalPrograms}
                  </div>
                </div>
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
                  <div className="text-xs text-slate-500 dark:text-slate-400">Published</div>
                  <div className="font-display text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
                    {stats.published}
                  </div>
                </div>
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
                  <div className="text-xs text-slate-500 dark:text-slate-400">Drafts</div>
                  <div className="font-display text-2xl font-bold text-slate-600 dark:text-slate-300 mt-1 tabular-nums">
                    {stats.draft}
                  </div>
                </div>
                <div className="col-span-2 md:col-span-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
                  <div className="text-xs text-slate-500 dark:text-slate-400">Coming Soon</div>
                  <div className="font-display text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1 tabular-nums">
                    {stats.comingSoon}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Subject-wise stats */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                  <h2 className="font-display text-base font-bold mb-4">
                    My Subject-Wise Program Statistics
                  </h2>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                          <th className="py-2 font-semibold">Subject</th>
                          <th className="py-2 font-semibold text-right">Published</th>
                          <th className="py-2 font-semibold text-right">Coming Soon</th>
                          <th className="py-2 font-semibold text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {mySubjects.length > 0 ? (
                          mySubjects.map((s) => {
                            const list = myPrograms.filter((p) => p.subjectId === s.id);
                            return (
                              <tr key={s.id}>
                                <td className="py-3">
                                  <div className="font-semibold text-slate-900 dark:text-white">
                                    {s.subjectName}
                                  </div>
                                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                    {s.subjectCode} · {s.department} · {s.semester}
                                  </div>
                                </td>
                                <td className="py-3 text-right tabular-nums text-emerald-600 dark:text-emerald-400 font-semibold">
                                  {list.filter((p) => p.status === 'Published').length}
                                </td>
                                <td className="py-3 text-right tabular-nums text-amber-600 dark:text-amber-400">
                                  {list.filter((p) => p.status === 'Coming Soon').length}
                                </td>
                                <td className="py-3 text-right tabular-nums font-semibold">
                                  {list.length}
                                </td>
                              </tr>
                            );
                          })
                        ) : (
                          <tr>
                            <td colSpan={4} className="py-6 text-center text-slate-500 dark:text-slate-400">
                              You haven&apos;t created any subjects yet. Click &quot;New Subject&quot; to get started.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Recently Updated Programs */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                  <h2 className="font-display text-base font-bold mb-4">
                    My Recently Updated Programs
                  </h2>
                  <div className="space-y-2.5">
                    {myPrograms.length > 0 ? (
                      [...myPrograms]
                        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
                        .slice(0, 6)
                        .map((p) => (
                          <div
                            key={p.id}
                            className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                                Exp {p.experimentNumber}: {p.title}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                {subjectMap.get(p.subjectId)?.subjectCode} · {p.programmingLanguage} ·{' '}
                                {p.status}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => openEditProgramForm(p)}
                              className="px-2.5 py-1 text-xs font-semibold rounded border border-slate-200 dark:border-slate-700 hover:border-blue-500 shrink-0 cursor-pointer"
                            >
                              Edit
                            </button>
                          </div>
                        ))
                    ) : (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Programs added under your subjects will appear here.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 2. MANAGE SUBJECTS */}
          {activeTab === 'subjects' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl font-bold">Manage Subjects</h1>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Dynamically add, edit, or delete college laboratory subjects.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openNewSubjectForm}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Create Subject
                </button>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                        <th className="px-4 py-3 font-semibold">Code</th>
                        <th className="px-4 py-3 font-semibold">Subject Name</th>
                        <th className="px-4 py-3 font-semibold">Semester / Department</th>
                        <th className="px-4 py-3 font-semibold">Year</th>
                        <th className="px-4 py-3 font-semibold text-right">Programs</th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 font-semibold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {mySubjects.length > 0 ? (
                        mySubjects.map((s) => {
                          const count = myPrograms.filter((p) => p.subjectId === s.id).length;
                          return (
                            <tr key={s.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                              <td className="px-4 py-3.5 font-mono-code font-semibold text-blue-600 dark:text-blue-400">
                                {s.subjectCode}
                              </td>
                              <td className="px-4 py-3.5 font-semibold text-slate-900 dark:text-white">
                                {s.subjectName}
                              </td>
                              <td className="px-4 py-3.5 text-slate-600 dark:text-slate-400">
                                {s.semester} · {s.department}
                              </td>
                              <td className="px-4 py-3.5 tabular-nums">{s.academicYear}</td>
                              <td className="px-4 py-3.5 text-right tabular-nums font-semibold">
                                {count}
                              </td>
                              <td className="px-4 py-3.5">
                                <span
                                  className={`font-semibold ${
                                    s.status === 'Active'
                                      ? 'text-emerald-600 dark:text-emerald-400'
                                      : 'text-slate-500'
                                  }`}
                                >
                                  {s.status}
                                </span>
                              </td>
                              <td className="px-4 py-3.5 text-right">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => openEditSubjectForm(s)}
                                    className="p-1.5 rounded border border-slate-200 dark:border-slate-700 hover:border-blue-500 text-slate-600 dark:text-slate-300 cursor-pointer"
                                    aria-label={`Edit ${s.subjectName}`}
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onDeleteSubject(s.id);
                                      showToast(`Deleted subject "${s.subjectName}".`);
                                    }}
                                    className="p-1.5 rounded border border-slate-200 dark:border-slate-700 hover:border-red-500 text-red-600 dark:text-red-400 cursor-pointer"
                                    aria-label={`Delete ${s.subjectName}`}
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      ) : (
                        <tr>
                          <td colSpan={7} className="px-4 py-8 text-center text-slate-500 dark:text-slate-400">
                            No subjects owned by {facultyUser.name} yet. Subjects created by other faculty are isolated from your account.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 3. CREATE / EDIT SUBJECT FORM */}
          {activeTab === 'subject-form' && (
            <div className="max-w-3xl space-y-5">
              <h1 className="font-display text-2xl font-bold">
                {editingSubjectId ? 'Edit Subject' : 'Create New Subject'}
              </h1>

              <form
                onSubmit={handleSubjectSubmit}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
              >
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold mb-1.5">Subject Name *</label>
                    <input
                      type="text"
                      required
                      value={subjName}
                      onChange={(e) => setSubjName(e.target.value)}
                      placeholder="e.g. Operating Systems Lab"
                      className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Subject Code *</label>
                    <input
                      type="text"
                      required
                      value={subjCode}
                      onChange={(e) => setSubjCode(e.target.value)}
                      placeholder="e.g. CS402L"
                      className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono-code"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Semester *</label>
                    <select
                      required
                      value={subjSemester}
                      onChange={(e) => setSubjSemester(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      {SEMESTER_OPTIONS.map((sem) => (
                        <option key={sem} value={sem}>
                          {sem}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Department *</label>
                    <select
                      required
                      value={subjDept}
                      onChange={(e) => setSubjDept(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      {deptOptions.map((dept) => (
                        <option key={dept} value={dept}>
                          {dept}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Academic Year *</label>
                    <input
                      type="text"
                      required
                      value={subjYear}
                      onChange={(e) => setSubjYear(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1.5">Subject Description *</label>
                  <textarea
                    rows={3}
                    required
                    value={subjDesc}
                    onChange={(e) => setSubjDesc(e.target.value)}
                    placeholder="Describe the laboratory objectives and core topics..."
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">
                      Cover Image (Upload or Preset)
                    </label>
                    <div className="flex gap-2 mb-2">
                      <button
                        type="button"
                        onClick={() => setSubjImage(DSA_BANNER_URL)}
                        className="px-2.5 py-1 text-[11px] font-semibold rounded border border-slate-200 dark:border-slate-700 hover:border-blue-500 cursor-pointer"
                      >
                        Algorithms Theme
                      </button>
                      <button
                        type="button"
                        onClick={() => setSubjImage(SYSTEMS_BANNER_URL)}
                        className="px-2.5 py-1 text-[11px] font-semibold rounded border border-slate-200 dark:border-slate-700 hover:border-blue-500 cursor-pointer"
                      >
                        Systems Theme
                      </button>
                    </div>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) =>
                        handleFileUpload(e.target.files?.[0], 'image', (_n, url) =>
                          setSubjImage(url)
                        )
                      }
                      className="w-full text-xs text-slate-600 dark:text-slate-400"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Status</label>
                    <select
                      value={subjStatus}
                      onChange={(e) => setSubjStatus(e.target.value as SubjectStatus)}
                      className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>
                </div>

                <div className="pt-3 flex gap-2">
                  <button
                    type="submit"
                    className="px-5 py-2.5 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
                  >
                    {editingSubjectId ? 'Save Subject Changes' : 'Create Subject'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('subjects')}
                    className="px-4 py-2.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* 4. MANAGE PROGRAMS */}
          {activeTab === 'programs' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl font-bold">Manage Lab Programs</h1>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Control publishing status, edit program content, or annotate code lines.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openNewProgramForm}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add New Program
                </button>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <select
                  value={progFilterSubject}
                  onChange={(e) => setProgFilterSubject(e.target.value)}
                  className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="">All My Subjects</option>
                  {mySubjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.subjectCode} — {s.subjectName}
                    </option>
                  ))}
                </select>
                <select
                  value={progFilterStatus}
                  onChange={(e) => setProgFilterStatus(e.target.value)}
                  className="px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="">All Statuses</option>
                  <option value="Published">Published</option>
                  <option value="Draft">Draft</option>
                  <option value="Coming Soon">Coming Soon</option>
                </select>
                <div className="flex items-center justify-end text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {filteredPrograms.length} program(s)
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                        <th className="px-4 py-3 font-semibold">Exp #</th>
                        <th className="px-4 py-3 font-semibold">Program Title</th>
                        <th className="px-4 py-3 font-semibold">Subject</th>
                        <th className="px-4 py-3 font-semibold">Language</th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 font-semibold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {filteredPrograms.map((p) => (
                        <tr key={p.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                          <td className="px-4 py-3.5 font-bold tabular-nums">
                            {p.experimentNumber}
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="font-semibold text-slate-900 dark:text-white">
                              {p.title}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                              {p.explanations.length} line explanation(s)
                            </div>
                          </td>
                          <td className="px-4 py-3.5 font-mono-code">
                            {subjectMap.get(p.subjectId)?.subjectCode}
                          </td>
                          <td className="px-4 py-3.5 font-mono-code">{p.programmingLanguage}</td>
                          <td className="px-4 py-3.5">
                            <select
                              value={p.status}
                              onChange={(e) => {
                                const next = e.target.value as ProgramStatus;
                                onQuickProgramStatus(p.id, next);
                                showToast(`Program status set to ${next}.`);
                              }}
                              aria-label={`Status for ${p.title}`}
                              className="px-2 py-1 text-xs font-semibold rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                            >
                              <option value="Published">Published</option>
                              <option value="Draft">Draft</option>
                              <option value="Coming Soon">Coming Soon</option>
                            </select>
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setExpProgramId(p.id);
                                  setExpStart(1);
                                  setExpEnd(1);
                                  setExpText('');
                                  setActiveTab('explanations');
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer"
                              >
                                <ListChecks className="w-3.5 h-3.5" />
                                Lines
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditProgramForm(p)}
                                className="p-1.5 rounded border border-slate-200 dark:border-slate-700 hover:border-blue-500 cursor-pointer"
                                aria-label="Edit program"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteProgram(p.id);
                                  showToast(`Deleted "${p.title}".`);
                                }}
                                className="p-1.5 rounded border border-slate-200 dark:border-slate-700 hover:border-red-500 text-red-600 dark:text-red-400 cursor-pointer"
                                aria-label="Delete program"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 5. ADD / EDIT PROGRAM FORM (WITH AI EXPLANATION & INLINE LINE REVIEW) */}
          {activeTab === 'program-form' && (
            <div className="max-w-4xl space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="font-display text-2xl font-bold">
                    {editingProgramId ? 'Edit Lab Program' : 'Add New Lab Program'}
                  </h1>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Paste source code and click Generate AI Explanation (Gemini API on Python Flask backend), review line-by-line notes, then save as Draft or Publish.
                  </p>
                </div>
                {editingProgramId && (
                  <button
                    type="button"
                    onClick={() => onPreviewProgram(editingProgramId)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 hover:border-blue-500 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Preview Program
                  </button>
                )}
              </div>

              <form
                onSubmit={handleProgramSubmit}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
              >
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold mb-1.5">My Subject *</label>
                    <select
                      required
                      value={pSubjectId}
                      onChange={(e) => setPSubjectId(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      {mySubjects.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.subjectCode} — {s.subjectName} ({s.department})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Experiment # *</label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={pExpNum}
                      onChange={(e) => setPExpNum(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Status *</label>
                    <select
                      value={pStatus}
                      onChange={(e) => setPStatus(e.target.value as ProgramStatus)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      <option value="Draft">Draft</option>
                      <option value="Published">Published</option>
                      <option value="Coming Soon">Coming Soon</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold mb-1.5">Program Title *</label>
                    <input
                      type="text"
                      required
                      value={pTitle}
                      onChange={(e) => setPTitle(e.target.value)}
                      placeholder="e.g. Quick Sort Implementation"
                      className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">
                      Programming Language *
                    </label>
                    <input
                      type="text"
                      required
                      value={pLang}
                      onChange={(e) => setPLang(e.target.value)}
                      placeholder="C, Python, Java, Verilog..."
                      className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                </div>

                {/* Source Code + AI Generation Action Bar */}
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                    <label className="block text-xs font-semibold">Source Code</label>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={aiLoading}
                        onClick={() => triggerAiGenerate(false)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        {aiLoading ? 'Generating...' : 'Generate AI Explanation'}
                      </button>
                      <button
                        type="button"
                        disabled={aiLoading}
                        onClick={() => triggerAiGenerate(true)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/40 disabled:opacity-60 cursor-pointer"
                      >
                        <RotateCw className="w-3.5 h-3.5" />
                        {confirmRegenPending ? 'Confirm Regenerate' : 'Regenerate Explanation'}
                      </button>
                    </div>
                  </div>
                  <textarea
                    rows={10}
                    value={pCode}
                    onChange={(e) => setPCode(e.target.value)}
                    placeholder="Paste full source code here, then click Generate AI Explanation..."
                    className="w-full px-3.5 py-2.5 text-xs font-mono-code rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-950 text-slate-100"
                  />
                </div>

                {aiMessage && (
                  <div
                    className={`px-3.5 py-2.5 rounded-lg border text-xs flex flex-wrap items-center justify-between gap-2 ${
                      aiMessage.kind === 'error'
                        ? 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900 text-red-700 dark:text-red-300'
                        : aiMessage.kind === 'success'
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300'
                        : 'bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-900 text-blue-700 dark:text-blue-300'
                    }`}
                  >
                    <span>{aiMessage.text}</span>
                    {aiMessage.kind === 'error' && (
                      <button
                        type="button"
                        onClick={() => triggerAiGenerate(false)}
                        className="px-2.5 py-1 text-xs font-semibold rounded border border-red-300 dark:border-red-700 hover:bg-red-100 dark:hover:bg-red-900/40 cursor-pointer"
                      >
                        Retry
                      </button>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Aim *</label>
                    <textarea
                      rows={3}
                      required
                      value={pAim}
                      onChange={(e) => setPAim(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Problem Statement *</label>
                    <textarea
                      rows={3}
                      required
                      value={pProblem}
                      onChange={(e) => setPProblem(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    Step-by-Step Algorithm (one step per line)
                  </label>
                  <textarea
                    rows={4}
                    value={pAlgorithm}
                    onChange={(e) => setPAlgorithm(e.target.value)}
                    placeholder="Start and read input array..."
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>

                {/* Inline Editable Line-by-Line Explanations */}
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="font-display text-sm font-bold">
                        Line-by-Line Explanations (Review &amp; Edit Individually)
                      </h2>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Edit AI-generated or manually created line explanations directly before saving or publishing.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const lastEnd = pInlineExplanations.length
                          ? pInlineExplanations[pInlineExplanations.length - 1].endLine
                          : 0;
                        setPInlineExplanations((prev) => [
                          ...prev,
                          {
                            id: `inline-exp-${Date.now()}`,
                            programId: editingProgramId || 'draft',
                            startLine: lastEnd + 1,
                            endLine: lastEnd + 1,
                            explanation: '',
                            sequenceNumber: prev.length + 1,
                          },
                        ]);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Line Row
                    </button>
                  </div>

                  {pInlineExplanations.length > 0 ? (
                    <div className="space-y-2.5">
                      {pInlineExplanations.map((row, idx) => (
                        <div
                          key={row.id}
                          className="p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <label className="text-[11px] text-slate-500">Start</label>
                            <input
                              type="number"
                              min={1}
                              value={row.startLine}
                              onChange={(e) => {
                                const val = Math.max(1, Number(e.target.value) || 1);
                                setPInlineExplanations((prev) =>
                                  prev.map((item, i) =>
                                    i === idx
                                      ? { ...item, startLine: val, endLine: Math.max(val, item.endLine) }
                                      : item
                                  )
                                );
                              }}
                              className="w-20 px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                            />
                            <label className="text-[11px] text-slate-500">End</label>
                            <input
                              type="number"
                              min={row.startLine}
                              value={row.endLine}
                              onChange={(e) => {
                                const val = Math.max(row.startLine, Number(e.target.value) || row.startLine);
                                setPInlineExplanations((prev) =>
                                  prev.map((item, i) => (i === idx ? { ...item, endLine: val } : item))
                                );
                              }}
                              className="w-20 px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setPInlineExplanations((prev) => prev.filter((_, i) => i !== idx))
                              }
                              className="ml-auto text-xs font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                            >
                              Remove
                            </button>
                          </div>
                          <textarea
                            rows={2}
                            value={row.explanation}
                            onChange={(e) => {
                              const val = e.target.value;
                              setPInlineExplanations((prev) =>
                                prev.map((item, i) => (i === idx ? { ...item, explanation: val } : item))
                              );
                            }}
                            placeholder="Explain what these lines do..."
                            className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      No line explanations yet. Click &quot;Add Line Row&quot; or generate with Gemini on the Flask backend.
                    </p>
                  )}
                </div>

                {/* Deep-Dive AI Fields */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Variables &amp; Functions</label>
                    <textarea
                      rows={2}
                      value={pVarsFuncs}
                      onChange={(e) => setPVarsFuncs(e.target.value)}
                      className="w-full px-3.5 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Loops &amp; Conditions</label>
                    <textarea
                      rows={2}
                      value={pLoopsConds}
                      onChange={(e) => setPLoopsConds(e.target.value)}
                      className="w-full px-3.5 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1.5">Execution Walkthrough</label>
                  <textarea
                    rows={2}
                    value={pWalkthrough}
                    onChange={(e) => setPWalkthrough(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Sample Input</label>
                    <textarea
                      rows={3}
                      value={pSampleInput}
                      onChange={(e) => setPSampleInput(e.target.value)}
                      className="w-full px-3.5 py-2 text-xs font-mono-code rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Expected Output</label>
                    <textarea
                      rows={3}
                      value={pOutput}
                      onChange={(e) => setPOutput(e.target.value)}
                      className="w-full px-3.5 py-2 text-xs font-mono-code rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-xs font-semibold mb-1.5">Time</label>
                      <input
                        type="text"
                        value={pTimeComp}
                        onChange={(e) => setPTimeComp(e.target.value)}
                        className="w-full px-3 py-2 text-sm font-mono-code rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-xs font-semibold mb-1.5">Time Reasoning</label>
                      <input
                        type="text"
                        value={pTimeReason}
                        onChange={(e) => setPTimeReason(e.target.value)}
                        className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-xs font-semibold mb-1.5">Space</label>
                      <input
                        type="text"
                        value={pSpaceComp}
                        onChange={(e) => setPSpaceComp(e.target.value)}
                        className="w-full px-3 py-2 text-sm font-mono-code rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-xs font-semibold mb-1.5">Space Reasoning</label>
                      <input
                        type="text"
                        value={pSpaceReason}
                        onChange={(e) => setPSpaceReason(e.target.value)}
                        className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1.5">Additional Notes</label>
                  <textarea
                    rows={2}
                    value={pNotes}
                    onChange={(e) => setPNotes(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">
                      Reference PDF Document (Optional)
                    </label>
                    <input
                      type="file"
                      accept="application/pdf,.pdf"
                      onChange={(e) =>
                        handleFileUpload(e.target.files?.[0], 'pdf', (fname, url) => {
                          setPRefPdfName(fname);
                          setPRefPdfData(url);
                        })
                      }
                      className="w-full text-xs text-slate-600 dark:text-slate-400"
                    />
                    {pRefPdfName && (
                      <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1">
                        Attached: {pRefPdfName}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">
                      Program Diagram Image (Optional)
                    </label>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) =>
                        handleFileUpload(e.target.files?.[0], 'image', (_n, url) =>
                          setPDiagramUrl(url)
                        )
                      }
                      className="w-full text-xs text-slate-600 dark:text-slate-400"
                    />
                    {pDiagramUrl && (
                      <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1">
                        Diagram image attached
                      </p>
                    )}
                  </div>
                </div>

                {/* Explicit Faculty Workflow Buttons: Save as Draft, Publish Program, Save & Preview */}
                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => saveProgramWithAction('save_draft')}
                    className="px-4 py-2.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Save as Draft
                  </button>
                  <button
                    type="button"
                    onClick={() => saveProgramWithAction('publish')}
                    className="px-5 py-2.5 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
                  >
                    Publish Program
                  </button>
                  <button
                    type="button"
                    onClick={() => saveProgramWithAction('preview')}
                    className="px-4 py-2.5 text-xs font-semibold rounded-lg border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer"
                  >
                    Save &amp; Preview Program
                  </button>
                  {editingProgramId && (
                    <button
                      type="button"
                      onClick={() => {
                        setExpProgramId(editingProgramId);
                        setActiveTab('explanations');
                      }}
                      className="px-4 py-2.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
                    >
                      Dedicated Line Editor
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveTab('programs')}
                    className="ml-auto px-4 py-2.5 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* 6. INTERACTIVE LINE-BY-LINE EXPLANATION EDITOR */}
          {activeTab === 'explanations' && expProgram && (() => {
            const lines = expProgram.sourceCode ? expProgram.sourceCode.split('\n') : [];
            const sorted = [...expProgram.explanations].sort(
              (a, b) => a.sequenceNumber - b.sequenceNumber || a.startLine - b.startLine
            );

            return (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h1 className="font-display text-2xl font-bold">
                      Line-by-Line Explanation Editor
                    </h1>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      Exp {expProgram.experimentNumber}: {expProgram.title}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => onPreviewProgram(expProgram.id)}
                      className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 cursor-pointer"
                    >
                      Preview Student Page
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('programs')}
                      className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
                    >
                      Done
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  {/* Clickable Code Picker */}
                  <div className="lg:col-span-6 bg-slate-950 text-slate-100 rounded-xl border border-slate-800 overflow-hidden">
                    <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-xs text-slate-300">
                      <span>Click any line to set start/end range</span>
                      <span className="tabular-nums text-slate-400">{lines.length} lines</span>
                    </div>
                    <div className="overflow-x-auto max-h-[540px]">
                      <table className="w-full border-collapse font-mono-code text-xs leading-6">
                        <tbody>
                          {lines.map((line, i) => {
                            const num = i + 1;
                            const inSelection = num >= expStart && num <= expEnd;
                            return (
                              <tr
                                key={num}
                                onClick={() => {
                                  if (!pickingEndLine) {
                                    setExpStart(num);
                                    setExpEnd(num);
                                    setPickingEndLine(true);
                                  } else {
                                    setExpStart(Math.min(expStart, num));
                                    setExpEnd(Math.max(expStart, num));
                                    setPickingEndLine(false);
                                  }
                                }}
                                className={`cursor-pointer ${
                                  inSelection ? 'bg-blue-500/25' : 'hover:bg-slate-900'
                                }`}
                              >
                                <td className="w-11 text-right pr-3 pl-2 text-slate-500 border-r border-slate-800 select-none tabular-nums">
                                  {num}
                                </td>
                                <td className="px-3 whitespace-pre">{line || ' '}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Explanation Form & List */}
                  <div className="lg:col-span-6 space-y-5">
                    <form
                      onSubmit={handleAddExplanation}
                      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3.5"
                    >
                      <h2 className="font-display text-sm font-bold">Add Line / Block Explanation</h2>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold mb-1">Start Line</label>
                          <input
                            type="number"
                            min={1}
                            max={Math.max(1, lines.length)}
                            value={expStart}
                            onChange={(e) => setExpStart(Number(e.target.value))}
                            className="w-full px-3 py-1.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold mb-1">End Line</label>
                          <input
                            type="number"
                            min={1}
                            max={Math.max(1, lines.length)}
                            value={expEnd}
                            onChange={(e) => setExpEnd(Number(e.target.value))}
                            className="w-full px-3 py-1.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1">Explanation *</label>
                        <textarea
                          rows={3}
                          required
                          value={expText}
                          onChange={(e) => setExpText(e.target.value)}
                          placeholder="Explain clearly what these lines execute..."
                          className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                      </div>
                      <button
                        type="submit"
                        className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
                      >
                        Add Explanation
                      </button>
                    </form>

                    <div className="space-y-3">
                      {sorted.map((exp) => (
                        <div
                          key={exp.id}
                          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4"
                        >
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <span className="font-mono-code text-xs font-semibold text-blue-600 dark:text-blue-400 tabular-nums">
                              Step {exp.sequenceNumber} ·{' '}
                              {exp.startLine === exp.endLine
                                ? `Line ${exp.startLine}`
                                : `Lines ${exp.startLine}–${exp.endLine}`}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDeleteExplanation(exp.id)}
                              className="text-xs font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                            >
                              Delete
                            </button>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            {exp.explanation}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* 6B. MANAGE DEPARTMENTS */}
          {activeTab === 'departments' && (
            <div className="max-w-3xl space-y-6">
              <div>
                <h1 className="font-display text-2xl font-bold">College Departments</h1>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Manage active academic branches dynamically without hardcoding filters.
                </p>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newDeptName.trim()) return;
                  onAddDepartment(newDeptName.trim());
                  setNewDeptName('');
                  showToast('Department added.');
                }}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-wrap gap-3"
              >
                <input
                  type="text"
                  required
                  value={newDeptName}
                  onChange={(e) => setNewDeptName(e.target.value)}
                  placeholder="e.g. Robotics & Automation"
                  className="flex-1 min-w-[200px] px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
                >
                  Add Department
                </button>
              </form>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {deptOptions.map((dept) => {
                    const count = store.subjects.filter((s) => s.department === dept).length;
                    return (
                      <div
                        key={dept}
                        className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2"
                      >
                        <span className="text-sm font-semibold text-slate-900 dark:text-white">
                          {dept}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          {count} subject(s)
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 7. STUDENT ACTIVITY (SCOPED TO THIS FACULTY'S PROGRAMS) */}
          {activeTab === 'activity' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-bold">My Student Activity Statistics</h1>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Live metrics across views, completions, and bookmarks on your own laboratory programs.
                </p>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
                  <div className="text-xs text-slate-500 dark:text-slate-400">My Programs</div>
                  <div className="font-display text-2xl font-bold mt-1 tabular-nums">
                    {myPrograms.length}
                  </div>
                </div>
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
                  <div className="text-xs text-slate-500 dark:text-slate-400">Program Views</div>
                  <div className="font-display text-2xl font-bold mt-1 tabular-nums">
                    {myViews.length}
                  </div>
                </div>
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
                  <div className="text-xs text-slate-500 dark:text-slate-400">Completed Labs</div>
                  <div className="font-display text-2xl font-bold text-blue-600 dark:text-blue-400 mt-1 tabular-nums">
                    {myProgress.filter((p) => p.completionStatus).length}
                  </div>
                </div>
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
                  <div className="text-xs text-slate-500 dark:text-slate-400">Bookmarks Saved</div>
                  <div className="font-display text-2xl font-bold mt-1 tabular-nums">
                    {myBookmarks.length}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                  <h2 className="font-display text-base font-bold mb-4">Most Viewed Experiments</h2>
                  <div className="space-y-2.5">
                    {viewCountsByProgram.map(({ program, views }) => (
                      <div
                        key={program.id}
                        className="flex items-center justify-between gap-3 py-2 border-b border-slate-100 dark:border-slate-800 last:border-0 text-xs"
                      >
                        <span className="truncate font-medium">
                          {subjectMap.get(program.subjectId)?.subjectCode} Exp{' '}
                          {program.experimentNumber}: {program.title}
                        </span>
                        <span className="font-mono-code font-semibold tabular-nums shrink-0">
                          {views} views
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                  <h2 className="font-display text-base font-bold mb-4">Recent Student Views</h2>
                  <div className="space-y-2.5">
                    {[...myViews]
                      .sort((a, b) => b.viewedAt.localeCompare(a.viewedAt))
                      .slice(0, 10)
                      .map((v) => {
                        const prog = myPrograms.find((p) => p.id === v.programId);
                        return (
                          <div
                            key={v.id}
                            className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs"
                          >
                            <span className="truncate">
                              <strong>{v.studentName}</strong> viewed Exp{' '}
                              {prog?.experimentNumber || '?'} ({prog?.title || 'Program'})
                            </span>
                            <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                              {new Date(v.viewedAt).toLocaleDateString()}
                            </span>
                          </div>
                        );
                      })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 8. PROFILE */}
          {activeTab === 'profile' && (
            <div className="max-w-xl space-y-5">
              <h1 className="font-display text-2xl font-bold">Faculty Profile</h1>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onUpdateProfile({
                    name: profName.trim() || facultyUser.name,
                    department: profDept.trim() || facultyUser.department,
                    designation: profDesignation.trim() || facultyUser.designation,
                    bio: profBio.trim(),
                  });
                  showToast('Faculty profile updated.');
                }}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
              >
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Full Name</label>
                  <input
                    type="text"
                    required
                    value={profName}
                    onChange={(e) => setProfName(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Email</label>
                  <input
                    type="email"
                    disabled
                    value={facultyUser.email}
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 text-slate-500"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Department</label>
                    <select
                      value={profDept}
                      onChange={(e) => setProfDept(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      {deptOptions.map((dept) => (
                        <option key={dept} value={dept}>
                          {dept}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">Designation</label>
                    <input
                      type="text"
                      value={profDesignation}
                      onChange={(e) => setProfDesignation(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Bio / Office Hours</label>
                  <textarea
                    rows={3}
                    value={profBio}
                    onChange={(e) => setProfBio(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
                >
                  Save Profile
                </button>
              </form>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
