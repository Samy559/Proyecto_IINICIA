import { getAllCourses } from '@/data/coursesData';

export type UserRole =
  | 'ESTUDIANTE'
  | 'DOCENTE'
  | 'ADMIN'
  | 'SUPERADMIN'
  | 'ADMIN_ACADEMICO'
  | 'PROFESOR';

export interface StudentCourseRecord {
  progress: number;
  grade: number | null;
  status: 'EN_CURSO' | 'APROBADO' | 'REPROBADO';
  feedback: string;
  completedLessons?: string[];
  quizPassed?: boolean;
  updatedAt?: string;
}

export interface InstitutionalAccount {
  id: string;
  matricula?: string;
  email: string;
  password?: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role: UserRole;
  twoFactorEnabled: boolean;
  twoFactorSecret?: string;
  enrolledCourses: string[];
  courseGrades?: Record<string, StudentCourseRecord>;
  createdBy?: string;
  createdAt: string;
}

// Remediación C-02: Nueva llave que NUNCA persiste contraseñas ni secretos 2FA en localStorage
const STORAGE_KEY = 'iinicia_institutional_accounts_v2_safe';
const LEGACY_INSECURE_KEY = 'iinicia_institutional_accounts_v1';

export const DEFAULT_ACCOUNTS: InstitutionalAccount[] = [
  {
    id: 'prof-01',
    matricula: 'PROF2026',
    email: 'profesor@iinicia.org',
    firstName: 'Dr. Alejandro',
    lastName: 'Mendoza',
    phone: '+52 55 4433 2211',
    role: 'DOCENTE',
    twoFactorEnabled: true,
    enrolledCourses: ['base-de-datos', 'inter-comunicaciones'],
    createdBy: 'Sistema Institucional',
    createdAt: '2026-11-01',
  },
  {
    id: 'admin-01',
    matricula: 'ADMIN2026',
    email: 'admin@iinicia.org',
    firstName: 'Dirección',
    lastName: 'Académica IINICIA',
    phone: '+52 55 1122 3344',
    role: 'ADMIN',
    twoFactorEnabled: true,
    enrolledCourses: ['base-de-datos', 'inter-comunicaciones'],
    createdBy: 'Sistema Institucional',
    createdAt: '2026-11-01',
  },
  {
    id: 'stu-20260001',
    matricula: '20260001',
    email: '20260001@iinicia.org',
    firstName: 'Emma',
    lastName: 'Hart',
    phone: '+52 55 9876 5432',
    role: 'ESTUDIANTE',
    twoFactorEnabled: true,
    enrolledCourses: ['base-de-datos', 'inter-comunicaciones'],
    courseGrades: {},
    createdBy: 'Dr. Alejandro Mendoza (DOCENTE)',
    createdAt: '2026-11-05',
  },
];

function stripSensitiveFields(acc: InstitutionalAccount): InstitutionalAccount {
  const { password: _p, twoFactorSecret: _s, ...safe } = acc;
  return safe;
}

export function getStudentProgressKey(email: string, slug: string): string {
  return `iinicia_progress_${email.trim().toLowerCase()}_${slug}`;
}

/**
 * Calcula y sincroniza en tiempo real el estado académico de un alumno en un curso,
 * leyendo tanto `courseGrades` como el progreso guardado en `localStorage` por el aula virtual.
 */
export function resolveLiveStudentCourseRecord(
  student: InstitutionalAccount,
  courseSlug: string,
): StudentCourseRecord {
  const existingRecord = student.courseGrades?.[courseSlug];

  if (typeof window === 'undefined') {
    return (
      existingRecord || {
        progress: 0,
        grade: null,
        status: 'EN_CURSO',
        feedback: 'Inscrito en el curso.',
      }
    );
  }

  try {
    const course = getAllCourses().find((c) => c.slug === courseSlug);
    const totalLessons = course
      ? course.modules.reduce((acc, m) => acc + m.lessons.length, 0)
      : 4;
    const totalItems = totalLessons + 1;

    // 1. Check per-student progress key first (by email and by matricula)
    const studentEmail = (student.email || '').trim().toLowerCase();
    const studentMatricula = (
      student.matricula ||
      studentEmail.split('@')[0] ||
      ''
    )
      .trim()
      .toLowerCase();

    const perUserKey = getStudentProgressKey(studentEmail, courseSlug);
    const perMatriculaKey = getStudentProgressKey(
      `${studentMatricula}@iinicia.org`,
      courseSlug,
    );
    let rawProg =
      localStorage.getItem(perUserKey) || localStorage.getItem(perMatriculaKey);

    // 2. Also scan any iinicia_progress_* key in localStorage matching this student's matricula or email
    if (!rawProg) {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i) || '';
        if (
          k.startsWith('iinicia_progress_') &&
          k.endsWith(`_${courseSlug}`) &&
          studentMatricula &&
          k.toLowerCase().includes(studentMatricula)
        ) {
          rawProg = localStorage.getItem(k);
          if (rawProg) break;
        }
      }
    }

    // 3. Fallback: Check global `iinicia_progress_${courseSlug}` if it belongs to this student or last active student
    if (!rawProg) {
      const globalRaw = localStorage.getItem(`iinicia_progress_${courseSlug}`);
      if (globalRaw) {
        const parsedGlobal = JSON.parse(globalRaw);
        const fullStudentName =
          `${student.firstName} ${student.lastName}`.trim().toLowerCase();
        const progStudentEmail = (parsedGlobal.studentEmail || '')
          .trim()
          .toLowerCase();
        const progStudentName = (parsedGlobal.studentName || '')
          .trim()
          .toLowerCase();

        // Match if email matches, matricula matches, name matches, or if no email was tagged on the progress record
        if (
          progStudentEmail === studentEmail ||
          (studentMatricula && progStudentEmail.startsWith(studentMatricula)) ||
          (progStudentName && progStudentName === fullStudentName) ||
          !progStudentEmail
        ) {
          rawProg = globalRaw;
        }
      }
    }

    if (rawProg) {
      const parsed = JSON.parse(rawProg);
      const completedLessons: string[] = Array.isArray(parsed.completedLessons)
        ? parsed.completedLessons
        : [];
      const quizPassed = Boolean(parsed.quizPassed);
      const quizScore =
        parsed.quizScore !== null && parsed.quizScore !== undefined
          ? Number(parsed.quizScore)
          : null;

      const calculatedProgress = Math.min(
        100,
        Math.round(
          ((completedLessons.length + (quizPassed ? 1 : 0)) / totalItems) * 100,
        ),
      );

      // Si el alumno ya avanzó o terminó en el aula virtual, usar el mayor avance o el estado real
      const effectiveProgress = Math.max(
        calculatedProgress,
        existingRecord?.progress ?? 0,
      );
      const effectiveGrade =
        quizScore !== null ? quizScore : (existingRecord?.grade ?? null);

      let effectiveStatus: 'EN_CURSO' | 'APROBADO' | 'REPROBADO' =
        existingRecord?.status || 'EN_CURSO';

      if (quizPassed || (effectiveGrade !== null && effectiveGrade >= 70)) {
        effectiveStatus = 'APROBADO';
      } else if (quizScore !== null && quizScore < 70) {
        effectiveStatus = 'REPROBADO';
      }

      const defaultFeedback =
        effectiveStatus === 'APROBADO'
          ? `Curso finalizado y aprobado (${effectiveGrade ?? 100}%).`
          : effectiveProgress > 0
          ? `En progreso (${completedLessons.length}/${totalLessons} lecciones completadas).`
          : 'Inscrito en el curso.';

      return {
        progress: effectiveStatus === 'APROBADO' && effectiveProgress === 100 ? 100 : effectiveProgress,
        grade: effectiveGrade,
        status: effectiveStatus,
        feedback:
          existingRecord?.feedback &&
          existingRecord.feedback !== 'Inscrito en el curso.'
            ? existingRecord.feedback
            : defaultFeedback,
        completedLessons,
        quizPassed,
        updatedAt:
          parsed.completedAt ||
          existingRecord?.updatedAt ||
          new Date().toISOString().split('T')[0],
      };
    }
  } catch {
    // ignore json errors
  }

  return (
    existingRecord || {
      progress: 0,
      grade: null,
      status: 'EN_CURSO',
      feedback: 'Inscrito en el curso.',
    }
  );
}

function getRawAccountsFromStorage(): InstitutionalAccount[] {
  if (typeof window === 'undefined') return DEFAULT_ACCOUNTS;
  try {
    // Purgar cualquier llave antigua que tuviera contraseñas en texto plano, fusionando courseGrades sin perder avances
    if (localStorage.getItem(LEGACY_INSECURE_KEY)) {
      const legacyRaw = localStorage.getItem(LEGACY_INSECURE_KEY);
      localStorage.removeItem(LEGACY_INSECURE_KEY);
      if (legacyRaw) {
        const legacyParsed: InstitutionalAccount[] = JSON.parse(legacyRaw);
        const currentSafeRaw = localStorage.getItem(STORAGE_KEY);
        const currentSafe: InstitutionalAccount[] = currentSafeRaw
          ? JSON.parse(currentSafeRaw)
          : [];

        const mergedByEmail = new Map<string, InstitutionalAccount>();
        for (const acc of currentSafe) {
          mergedByEmail.set(acc.email.toLowerCase(), stripSensitiveFields(acc));
        }
        for (const leg of legacyParsed) {
          const emailKey = leg.email.toLowerCase();
          const existing = mergedByEmail.get(emailKey);
          if (!existing) {
            mergedByEmail.set(emailKey, stripSensitiveFields(leg));
          } else {
            mergedByEmail.set(emailKey, {
              ...existing,
              courseGrades: {
                ...(leg.courseGrades || {}),
                ...(existing.courseGrades || {}),
              },
            });
          }
        }
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify(Array.from(mergedByEmail.values())),
        );
      }
    }

    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const safeDefaults = DEFAULT_ACCOUNTS.map(stripSensitiveFields);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(safeDefaults));
      return safeDefaults;
    }
    const parsed: InstitutionalAccount[] = JSON.parse(raw);
    const merged = parsed.map(stripSensitiveFields);
    for (const def of DEFAULT_ACCOUNTS) {
      if (
        !merged.some((a) => a.email.toLowerCase() === def.email.toLowerCase())
      ) {
        merged.push(stripSensitiveFields(def));
      }
    }
    return merged;
  } catch {
    return DEFAULT_ACCOUNTS;
  }
}

export function getInstitutionalAccounts(): InstitutionalAccount[] {
  const accounts = getRawAccountsFromStorage();
  if (typeof window === 'undefined') return accounts;

  const allCourseSlugs = getAllCourses().map((c) => c.slug);

  // Reconcile live course progress for every student so the Teacher Panel is ALWAYS 100% up-to-date
  return accounts.map((acc) => {
    if (acc.role !== 'ESTUDIANTE') return acc;

    const enrolled = Array.from(
      new Set([...(acc.enrolledCourses || []), ...allCourseSlugs]),
    );
    const liveGrades: Record<string, StudentCourseRecord> = {
      ...(acc.courseGrades || {}),
    };

    for (const slug of enrolled) {
      liveGrades[slug] = resolveLiveStudentCourseRecord(acc, slug);
    }

    return {
      ...acc,
      enrolledCourses: acc.enrolledCourses?.length
        ? acc.enrolledCourses
        : ['base-de-datos', 'inter-comunicaciones'],
      courseGrades: liveGrades,
    };
  });
}

export function saveInstitutionalAccounts(accounts: InstitutionalAccount[]) {
  if (typeof window === 'undefined') return;
  // Remediación C-02: Sanitizar todas las cuentas antes de escribir en localStorage
  const safeAccounts = accounts.map(stripSensitiveFields);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(safeAccounts));
}

/**
 * Llamado automáticamente desde el Aula Virtual (/cursos/[slug]) cada vez que un alumno
 * completa una lección o presenta el examen final, para que el panel del profesor se actualice al instante.
 */
export function syncStudentProgressFromClassroom(params: {
  studentEmail?: string;
  studentId?: string;
  studentName?: string;
  courseSlug: string;
  completedLessons: string[];
  totalLessons: number;
  quizScore: number | null;
  quizPassed: boolean;
  completedAt?: string;
}) {
  if (typeof window === 'undefined') return;

  const accounts = getRawAccountsFromStorage();
  const targetEmail = (params.studentEmail || '').trim().toLowerCase();
  const targetId = params.studentId || '';

  const totalItems = params.totalLessons + 1;
  const progress = Math.min(
    100,
    Math.round(
      ((params.completedLessons.length + (params.quizPassed ? 1 : 0)) /
        totalItems) *
        100,
    ),
  );

  const status: 'EN_CURSO' | 'APROBADO' | 'REPROBADO' = params.quizPassed
    ? 'APROBADO'
    : params.quizScore !== null && params.quizScore < 70
    ? 'REPROBADO'
    : 'EN_CURSO';

  let foundStudent = false;

  const updatedAccounts = accounts.map((acc) => {
    const isMatch =
      (targetEmail && acc.email.toLowerCase() === targetEmail) ||
      (targetId && acc.id === targetId);

    if (!isMatch) return acc;
    foundStudent = true;

    const prevRecord = acc.courseGrades?.[params.courseSlug];
    const enrolled = Array.from(
      new Set([...(acc.enrolledCourses || []), params.courseSlug]),
    );

    const feedback =
      prevRecord?.feedback && prevRecord.feedback !== 'Inscrito en el curso.'
        ? prevRecord.feedback
        : status === 'APROBADO'
        ? `Curso completado y examen aprobado con ${params.quizScore ?? 100}%.`
        : `Avance registrado: ${params.completedLessons.length} de ${params.totalLessons} lecciones.`;

    return {
      ...acc,
      enrolledCourses: enrolled,
      courseGrades: {
        ...(acc.courseGrades || {}),
        [params.courseSlug]: {
          progress,
          grade: params.quizScore ?? prevRecord?.grade ?? null,
          status,
          feedback,
          completedLessons: params.completedLessons,
          quizPassed: params.quizPassed,
          updatedAt:
            params.completedAt || new Date().toISOString().split('T')[0],
        },
      },
    };
  });

  // Si el alumno se registró por fuera y no estaba aún en la lista institucional, agregarlo para que el profesor lo vea
  if (!foundStudent && targetEmail && !['profesor@iinicia.org', 'admin@iinicia.org'].includes(targetEmail)) {
    const nameParts = (params.studentName || targetEmail.split('@')[0]).split(' ');
    const firstName = nameParts[0] || 'Estudiante';
    const lastName = nameParts.slice(1).join(' ') || 'IINICIA';
    const matricula = targetEmail.split('@')[0];

    updatedAccounts.unshift({
      id: targetId || `stu-${matricula}-${Date.now()}`,
      matricula,
      email: targetEmail,
      password: 'Alumno2026!',
      firstName,
      lastName,
      role: 'ESTUDIANTE',
      twoFactorEnabled: true,
      twoFactorSecret: `IINICIA-2FA-${matricula.toUpperCase()}`,
      enrolledCourses: ['base-de-datos', 'inter-comunicaciones', params.courseSlug],
      courseGrades: {
        [params.courseSlug]: {
          progress,
          grade: params.quizScore,
          status,
          feedback:
            status === 'APROBADO'
              ? `Curso completado y examen aprobado con ${params.quizScore ?? 100}%.`
              : `Avance registrado: ${params.completedLessons.length} de ${params.totalLessons} lecciones.`,
          completedLessons: params.completedLessons,
          quizPassed: params.quizPassed,
          updatedAt:
            params.completedAt || new Date().toISOString().split('T')[0],
        },
      },
      createdBy: 'Sincronización Aula Virtual',
      createdAt: new Date().toISOString().split('T')[0],
    });
  }

  saveInstitutionalAccounts(updatedAccounts);
}

export function findAccountByIdentifier(
  identifier: string,
): InstitutionalAccount | undefined {
  const clean = identifier.trim().toLowerCase();
  if (!clean) return undefined;
  const normalizedEmail =
    clean === 'maestro@iinicia.org' ||
    clean === 'maestro' ||
    clean === 'docente@iinicia.org'
      ? 'profesor@iinicia.org'
      : clean.includes('@')
      ? clean
      : `${clean}@iinicia.org`;

  const accounts = getInstitutionalAccounts();
  return accounts.find(
    (a) =>
      a.email.toLowerCase() === normalizedEmail ||
      (a.matricula && a.matricula.toLowerCase() === clean),
  );
}

export function generateNextMatricula(): string {
  const accounts = getInstitutionalAccounts();
  const numericMatriculas = accounts
    .map((a) => parseInt(a.matricula || '', 10))
    .filter((n) => !isNaN(n) && n >= 20260000);
  const max =
    numericMatriculas.length > 0 ? Math.max(...numericMatriculas) : 20260001;
  return (max + 1).toString();
}

export function createStudentWithMatricula(params: {
  matricula: string;
  firstName: string;
  lastName: string;
  password: string;
  phone?: string;
  enrolledCourses: string[];
  createdBy: string;
}): InstitutionalAccount {
  const cleanMatricula = params.matricula
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '');
  if (!cleanMatricula) {
    throw new Error('El número de matrícula es obligatorio.');
  }

  const email = `${cleanMatricula}@iinicia.org`.toLowerCase();
  const accounts = getRawAccountsFromStorage();

  if (
    accounts.some(
      (a) =>
        a.email.toLowerCase() === email ||
        (a.matricula &&
          a.matricula.toLowerCase() === cleanMatricula.toLowerCase()),
    )
  ) {
    throw new Error(
      `La matrícula ${cleanMatricula} (${email}) ya está registrada.`,
    );
  }

  const courses =
    params.enrolledCourses.length > 0
      ? params.enrolledCourses
      : ['base-de-datos', 'inter-comunicaciones'];

  const initialGrades: Record<string, StudentCourseRecord> = {};
  for (const cSlug of courses) {
    initialGrades[cSlug] = {
      progress: 0,
      grade: null,
      status: 'EN_CURSO',
      feedback: 'Inscrito en el curso.',
      updatedAt: new Date().toISOString().split('T')[0],
    };
  }

  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  const newAccount: InstitutionalAccount = {
    id: `stu-${cleanMatricula}-${Date.now()}`,
    matricula: cleanMatricula,
    email,
    password: params.password,
    firstName: params.firstName.trim(),
    lastName: params.lastName.trim(),
    phone: params.phone?.trim() || '',
    role: 'ESTUDIANTE',
    twoFactorEnabled: true,
    twoFactorSecret: `IINICIA-2FA-${cleanMatricula}-${randomSuffix}`,
    enrolledCourses: courses,
    courseGrades: initialGrades,
    createdBy: params.createdBy,
    createdAt: new Date().toISOString().split('T')[0],
  };

  const updated = [newAccount, ...accounts];
  saveInstitutionalAccounts(updated);
  return newAccount;
}

export function updateAccountPhoneNumber(
  idOrEmail: string,
  phone: string,
): InstitutionalAccount | null {
  const clean = (idOrEmail || '').trim().toLowerCase();
  const formattedPhone = phone.trim();
  const accounts = getRawAccountsFromStorage();
  let updatedAcc: InstitutionalAccount | null = null;

  const next = accounts.map((acc) => {
    if (
      acc.id.toLowerCase() === clean ||
      acc.email.toLowerCase() === clean ||
      (acc.matricula && acc.matricula.toLowerCase() === clean)
    ) {
      updatedAcc = { ...acc, phone: formattedPhone };
      return updatedAcc;
    }
    return acc;
  });

  saveInstitutionalAccounts(next);
  return updatedAcc;
}

export function updateStudentAccountByTeacher(
  studentId: string,
  updates: {
    firstName?: string;
    lastName?: string;
    matricula?: string;
    password?: string;
    phone?: string;
    enrolledCourses?: string[];
    courseSlug?: string;
    courseRecord?: StudentCourseRecord;
  },
): InstitutionalAccount | null {
  const accounts = getRawAccountsFromStorage();
  let updatedStudent: InstitutionalAccount | null = null;

  const nextAccounts = accounts.map((acc) => {
    if (acc.id !== studentId) return acc;

    const cleanMatricula = updates.matricula
      ? updates.matricula.trim().replace(/[^a-zA-Z0-9_-]/g, '')
      : acc.matricula;
    const nextEmail = cleanMatricula
      ? `${cleanMatricula.toLowerCase()}@iinicia.org`
      : acc.email;

    const nextCourseGrades = { ...(acc.courseGrades || {}) };
    if (updates.courseSlug && updates.courseRecord) {
      nextCourseGrades[updates.courseSlug] = {
        ...updates.courseRecord,
        updatedAt: new Date().toISOString().split('T')[0],
      };

      // Also sync back to the student's classroom localStorage key so the student sees the teacher's edits!
      if (typeof window !== 'undefined') {
        const perUserKey = getStudentProgressKey(nextEmail, updates.courseSlug);
        const existingRaw =
          localStorage.getItem(perUserKey) ||
          localStorage.getItem(`iinicia_progress_${updates.courseSlug}`);
        const parsedProg = existingRaw ? JSON.parse(existingRaw) : {};
        const course = getAllCourses().find(
          (c) => c.slug === updates.courseSlug,
        );
        const allLessonIds = course
          ? course.modules.flatMap((m) => m.lessons.map((l) => l.id))
          : [];

        const syncedPayload = {
          ...parsedProg,
          enrolled: true,
          studentEmail: nextEmail,
          studentName: `${
            updates.firstName ? updates.firstName.trim() : acc.firstName
          } ${
            updates.lastName ? updates.lastName.trim() : acc.lastName
          }`.trim(),
          completedLessons:
            updates.courseRecord.progress >= 100
              ? allLessonIds
              : parsedProg.completedLessons || [],
          quizScore: updates.courseRecord.grade,
          quizPassed:
            updates.courseRecord.status === 'APROBADO' ||
            (updates.courseRecord.grade !== null &&
              updates.courseRecord.grade >= 70),
        };
        localStorage.setItem(perUserKey, JSON.stringify(syncedPayload));
      }
    }

    const nextEnrolled = updates.enrolledCourses
      ? updates.enrolledCourses
      : updates.courseSlug &&
        !(acc.enrolledCourses || []).includes(updates.courseSlug)
      ? [...(acc.enrolledCourses || []), updates.courseSlug]
      : acc.enrolledCourses;

    updatedStudent = {
      ...acc,
      firstName: updates.firstName ? updates.firstName.trim() : acc.firstName,
      lastName: updates.lastName ? updates.lastName.trim() : acc.lastName,
      matricula: cleanMatricula,
      email: nextEmail,
      password: updates.password ? updates.password : acc.password,
      phone: updates.phone !== undefined ? updates.phone.trim() : acc.phone,
      enrolledCourses: nextEnrolled,
      courseGrades: nextCourseGrades,
    };

    return updatedStudent;
  });

  saveInstitutionalAccounts(nextAccounts);
  return updatedStudent;
}

export function deleteInstitutionalAccount(
  idOrEmail: string,
): InstitutionalAccount[] {
  const clean = idOrEmail.trim().toLowerCase();
  const accounts = getRawAccountsFromStorage();
  const filtered = accounts.filter(
    (a) => a.id.toLowerCase() !== clean && a.email.toLowerCase() !== clean,
  );
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
  }
  return filtered;
}
