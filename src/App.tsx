/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { AuthView } from './components/AuthView';
import { FacultyDashboard } from './components/FacultyDashboard';
import { LandingView } from './components/LandingView';
import { StudentPortal, StudentSubView } from './components/StudentPortal';
import { loadStore, saveStore } from './data/seedData';
import {
  LabMateStore,
  Program,
  ProgramExplanation,
  ProgramStatus,
  Subject,
  User,
} from './types/labmate';

type AppRoute = 'landing' | 'auth' | 'student' | 'faculty';

export default function App() {
  const [store, setStore] = useState<LabMateStore>(() => loadStore());
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [route, setRoute] = useState<AppRoute>('landing');
  const [studentSubView, setStudentSubView] = useState<StudentSubView>('dashboard');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(null);
  const [selectedProgramId, setSelectedProgramId] = useState<string | null>(null);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('labmate_dark_mode') === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    saveStore(store);
  }, [store]);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('labmate_dark_mode', String(darkMode));
    } catch {
      // ignore storage errors
    }
  }, [darkMode]);

  const currentUser: User | null = currentUserId
    ? store.users.find((u) => u.id === currentUserId) || null
    : null;

  const activeStudentKey = currentUser?.id || 'guest-student';

  const openSubject = (subjectId: string) => {
    setSelectedSubjectId(subjectId);
    setStudentSubView('subject');
    setRoute('student');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openProgram = (programId: string) => {
    const program = store.programs.find((p) => p.id === programId);
    if (!program) return;
    const subject = store.subjects.find((s) => s.id === program.subjectId);

    // Role & ownership guard: unpublished programs are accessible ONLY to their owning faculty
    const isOwningFaculty =
      currentUser?.role === 'faculty' && subject?.createdBy === currentUser.id;
    if (program.status !== 'Published' && !isOwningFaculty) {
      return;
    }

    setSelectedProgramId(programId);
    setSelectedSubjectId(program.subjectId);
    setStudentSubView('program');
    setRoute('student');

    // Record ProgramView
    setStore((prev) => ({
      ...prev,
      views: [
        {
          id: `vw-${Date.now()}`,
          studentId: activeStudentKey,
          studentName: currentUser?.name || 'Guest Student',
          programId,
          viewedAt: new Date().toISOString(),
        },
        ...prev.views.slice(0, 199),
      ],
    }));

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleComplete = (programId: string) => {
    setStore((prev) => {
      const existing = prev.progress.find(
        (pr) => pr.studentId === activeStudentKey && pr.programId === programId
      );
      if (existing) {
        return {
          ...prev,
          progress: prev.progress.map((pr) =>
            pr.id === existing.id
              ? {
                  ...pr,
                  completionStatus: !pr.completionStatus,
                  completedAt: !pr.completionStatus ? new Date().toISOString() : null,
                }
              : pr
          ),
        };
      }
      return {
        ...prev,
        progress: [
          ...prev.progress,
          {
            id: `pr-${Date.now()}`,
            studentId: activeStudentKey,
            programId,
            completionStatus: true,
            completedAt: new Date().toISOString(),
          },
        ],
      };
    });
  };

  const handleToggleBookmark = (programId: string) => {
    setStore((prev) => {
      const exists = prev.bookmarks.find(
        (bm) => bm.studentId === activeStudentKey && bm.programId === programId
      );
      if (exists) {
        return {
          ...prev,
          bookmarks: prev.bookmarks.filter((bm) => bm.id !== exists.id),
        };
      }
      return {
        ...prev,
        bookmarks: [
          {
            id: `bm-${Date.now()}`,
            studentId: activeStudentKey,
            programId,
            createdAt: new Date().toISOString(),
          },
          ...prev.bookmarks,
        ],
      };
    });
  };

  const handleAddDepartment = (deptName: string) => {
    const cleaned = deptName.trim();
    if (!cleaned || currentUser?.role !== 'faculty') return;
    setStore((prev) => {
      if (prev.departments.some((d) => d.toLowerCase() === cleaned.toLowerCase())) {
        return prev;
      }
      return {
        ...prev,
        departments: [...prev.departments, cleaned],
      };
    });
  };

  const handleSaveSubject = (subject: Subject, isEdit: boolean) => {
    if (!currentUser || currentUser.role !== 'faculty') return;
    setStore((prev) => {
      if (isEdit) {
        const existing = prev.subjects.find((s) => s.id === subject.id);
        if (!existing || existing.createdBy !== currentUser.id) return prev;
        return {
          ...prev,
          subjects: prev.subjects.map((s) =>
            s.id === subject.id ? { ...subject, createdBy: existing.createdBy } : s
          ),
        };
      }
      return {
        ...prev,
        subjects: [{ ...subject, createdBy: currentUser.id }, ...prev.subjects],
      };
    });
  };

  const handleDeleteSubject = (subjectId: string) => {
    if (!currentUser || currentUser.role !== 'faculty') return;
    setStore((prev) => {
      const target = prev.subjects.find((s) => s.id === subjectId);
      if (!target || target.createdBy !== currentUser.id) return prev;
      return {
        ...prev,
        subjects: prev.subjects.filter((s) => s.id !== subjectId),
        programs: prev.programs.filter((p) => p.subjectId !== subjectId),
      };
    });
  };

  const handleSaveProgram = (program: Program, isEdit: boolean) => {
    if (!currentUser || currentUser.role !== 'faculty') return;
    setStore((prev) => {
      const subject = prev.subjects.find((s) => s.id === program.subjectId);
      if (!subject || subject.createdBy !== currentUser.id) return prev;

      if (isEdit) {
        const existing = prev.programs.find((p) => p.id === program.id);
        const existingSubj = existing
          ? prev.subjects.find((s) => s.id === existing.subjectId)
          : null;
        if (!existing || !existingSubj || existingSubj.createdBy !== currentUser.id) return prev;
      }

      const prevProg = prev.programs.find((p) => p.id === program.id);
      const justPublished =
        program.status === 'Published' && (!prevProg || prevProg.status !== 'Published');

      const nextNotifications = justPublished
        ? [
            {
              id: `notif-${Date.now()}`,
              title: `New Program Published: Exp ${program.experimentNumber}`,
              message: `${program.title} is now live under ${subject.subjectName}.`,
              programId: program.id,
              createdAt: new Date().toISOString(),
            },
            ...prev.notifications,
          ]
        : prev.notifications;

      return {
        ...prev,
        programs: isEdit
          ? prev.programs.map((p) => (p.id === program.id ? program : p))
          : [...prev.programs, program],
        notifications: nextNotifications,
      };
    });
  };

  const handleDeleteProgram = (programId: string) => {
    if (!currentUser || currentUser.role !== 'faculty') return;
    setStore((prev) => {
      const target = prev.programs.find((p) => p.id === programId);
      const subject = target ? prev.subjects.find((s) => s.id === target.subjectId) : null;
      if (!target || !subject || subject.createdBy !== currentUser.id) return prev;
      return {
        ...prev,
        programs: prev.programs.filter((p) => p.id !== programId),
        bookmarks: prev.bookmarks.filter((b) => b.programId !== programId),
        progress: prev.progress.filter((pr) => pr.programId !== programId),
      };
    });
  };

  const handleQuickProgramStatus = (programId: string, status: ProgramStatus) => {
    if (!currentUser || currentUser.role !== 'faculty') return;
    setStore((prev) => {
      const target = prev.programs.find((p) => p.id === programId);
      const subject = target ? prev.subjects.find((s) => s.id === target.subjectId) : null;
      if (!target || !subject || subject.createdBy !== currentUser.id) return prev;
      const justPublished = target.status !== 'Published' && status === 'Published';

      return {
        ...prev,
        programs: prev.programs.map((p) =>
          p.id === programId ? { ...p, status, updatedAt: new Date().toISOString() } : p
        ),
        notifications: justPublished
          ? [
              {
                id: `notif-${Date.now()}`,
                title: `Program Published: Exp ${target.experimentNumber}`,
                message: `${target.title} is now available under ${subject.subjectName}.`,
                programId: target.id,
                createdAt: new Date().toISOString(),
              },
              ...prev.notifications,
            ]
          : prev.notifications,
      };
    });
  };

  const handleSaveExplanations = (programId: string, explanations: ProgramExplanation[]) => {
    if (!currentUser || currentUser.role !== 'faculty') return;
    setStore((prev) => {
      const target = prev.programs.find((p) => p.id === programId);
      const subject = target ? prev.subjects.find((s) => s.id === target.subjectId) : null;
      if (!target || !subject || subject.createdBy !== currentUser.id) return prev;
      return {
        ...prev,
        programs: prev.programs.map((p) =>
          p.id === programId ? { ...p, explanations, updatedAt: new Date().toISOString() } : p
        ),
      };
    });
  };

  const handleUpdateProfile = (updates: Partial<User>) => {
    if (!currentUser) return;
    setStore((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === currentUser.id ? { ...u, ...updates } : u)),
    }));
  };

  const handleAuthenticated = (user: User) => {
    setCurrentUserId(user.id);
    if (user.role === 'faculty') {
      setRoute('faculty');
    } else {
      setStudentSubView('dashboard');
      setRoute('student');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = () => {
    setCurrentUserId(null);
    setRoute('landing');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (route === 'auth') {
    return (
      <AuthView
        users={store.users}
        departments={store.departments}
        onBack={() => setRoute('landing')}
        onAuthenticated={handleAuthenticated}
        onRegisterUser={(user) =>
          setStore((prev) => ({ ...prev, users: [...prev.users, user] }))
        }
      />
    );
  }

  // Strict RBAC guard: only faculty users can render FacultyDashboard
  if (route === 'faculty' && currentUser?.role === 'faculty') {
    return (
      <FacultyDashboard
        store={store}
        facultyUser={currentUser}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
        onPreviewStudentPortal={() => {
          setStudentSubView('dashboard');
          setRoute('student');
        }}
        onPreviewProgram={openProgram}
        onAddDepartment={handleAddDepartment}
        onSaveSubject={handleSaveSubject}
        onDeleteSubject={handleDeleteSubject}
        onSaveProgram={handleSaveProgram}
        onDeleteProgram={handleDeleteProgram}
        onQuickProgramStatus={handleQuickProgramStatus}
        onSaveExplanations={handleSaveExplanations}
        onUpdateProfile={handleUpdateProfile}
        onLogout={handleLogout}
      />
    );
  }

  if (route === 'student') {
    return (
      <StudentPortal
        store={store}
        currentUser={currentUser}
        subView={studentSubView}
        selectedSubjectId={selectedSubjectId}
        selectedProgramId={selectedProgramId}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
        onNavigateHome={() => setRoute('landing')}
        onNavigateDashboard={() => setStudentSubView('dashboard')}
        onNavigateSearch={() => setStudentSubView('search')}
        onOpenSubject={openSubject}
        onOpenProgram={openProgram}
        onToggleComplete={handleToggleComplete}
        onToggleBookmark={handleToggleBookmark}
        onOpenAuth={() => setRoute('auth')}
        onOpenFacultyAdmin={() => {
          if (currentUser?.role === 'faculty') {
            setRoute('faculty');
          } else {
            setRoute('auth');
          }
        }}
        onLogout={handleLogout}
      />
    );
  }

  return (
    <LandingView
      subjects={store.subjects}
      programs={store.programs}
      currentUser={currentUser}
      darkMode={darkMode}
      onToggleDarkMode={() => setDarkMode((d) => !d)}
      onExploreLabs={() => {
        setStudentSubView('dashboard');
        setRoute('student');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }}
      onOpenSearch={() => {
        setStudentSubView('search');
        setRoute('student');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }}
      onOpenSubject={openSubject}
      onOpenFacultyLogin={() => setRoute('auth')}
      onOpenDashboard={() => {
        if (currentUser?.role === 'faculty') {
          setRoute('faculty');
        } else {
          setStudentSubView('dashboard');
          setRoute('student');
        }
      }}
    />
  );
}
