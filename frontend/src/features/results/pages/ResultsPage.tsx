import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import BrandLogo from '../../../components/BrandLogo';
import Sidebar from '../../../components/layout/Sidebar';
import Topbar from '../../../components/layout/Topbar';
import api from '../../../services/api';
import { useAuth } from '../../auth/AuthContext';

interface ResultRecord {
  id: string;
  studentId: string;
  courseCode: string;
  courseTitle: string;
  academicYear: string;
  semester: string;
  assessmentScore: number;
  examinationScore: number;
  totalScore: number;
  grade: string;
  gradePoints: number;
  creditUnits: number;
  status: string;
  publishedAt?: string | null;
}

interface AcademicSummary {
  gpa: number;
  totalCredits: number;
  courseCount: number;
}

interface SemesterGpa extends AcademicSummary {
  academicYear: string;
  semester: string;
}

interface StudentProfile {
  firstName: string;
  lastName: string;
  matricule: string;
  department: string;
  programme: string;
  level: string;
}

interface SemesterPeriod {
  key: string;
  academicYear: string;
  semester: string;
  results: ResultRecord[];
}

export default function ResultsPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [results, setResults] = useState<ResultRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [gpa, setGpa] = useState<AcademicSummary | null>(null);
  const [cgpa, setCgpa] = useState<AcademicSummary | null>(null);
  const [semesterGpas, setSemesterGpas] = useState<SemesterGpa[]>([]);
  const [studentProfile, setStudentProfile] =
    useState<StudentProfile | null>(null);
  const [statementOpen, setStatementOpen] = useState(() =>
    Boolean(searchParams.get('period')),
  );

  useEffect(() => {
    const endpoint = user?.role === 'STUDENT' ? '/results/me' : '/results';

    if (user?.role === 'STUDENT') {
      Promise.all([
        api.get<{ results: ResultRecord[] }>(endpoint),
        api.get<{ semesters: SemesterGpa[] }>('/academic-records/me/gpa'),
        api.get<AcademicSummary>('/academic-records/me/cgpa'),
        api.get<{ student: StudentProfile }>('/students/me'),
      ])
        .then(([resultsResponse, gpaResponse, cgpaResponse, profileResponse]) => {
          setResults(resultsResponse.data.results);
          setSemesterGpas(gpaResponse.data.semesters);
          const currentSemester = gpaResponse.data.semesters[0];
          setGpa(
            currentSemester
              ? {
                  gpa: currentSemester.gpa,
                  totalCredits: currentSemester.totalCredits,
                  courseCount: currentSemester.courseCount,
                }
              : { gpa: 0, totalCredits: 0, courseCount: 0 },
          );
          setCgpa(cgpaResponse.data);
          setStudentProfile(profileResponse.data.student);
        })
        .catch(() => setError('Unable to load results and academic summary'))
        .finally(() => setLoading(false));
    } else {
      api
        .get<{ results: ResultRecord[] }>(endpoint)
        .then((response) => setResults(response.data.results))
        .catch(() => setError('Unable to load results'))
        .finally(() => setLoading(false));
    }
  }, [user?.role]);

  const semesterPeriods = useMemo(() => {
    const periods = new Map<string, SemesterPeriod>();
    for (const result of results) {
      if (result.status !== 'PUBLISHED') continue;
      const key = `${result.academicYear}|${result.semester}`;
      const existing = periods.get(key);
      if (existing) {
        existing.results.push(result);
      } else {
        periods.set(key, {
          key,
          academicYear: result.academicYear,
          semester: result.semester,
          results: [result],
        });
      }
    }
    return Array.from(periods.values());
  }, [results]);

  const selectedPeriodKey =
    searchParams.get('period') ?? semesterPeriods[0]?.key ?? '';
  const selectedPeriod = semesterPeriods.find(
    (period) => period.key === selectedPeriodKey,
  );
  const selectedSemesterGpa = semesterGpas.find(
    (period) =>
      period.academicYear === selectedPeriod?.academicYear &&
      period.semester === selectedPeriod?.semester,
  );

  const reloadResults = () => {
    const endpoint = user?.role === 'STUDENT' ? '/results/me' : '/results';
    api
      .get<{ results: ResultRecord[] }>(endpoint)
      .then((response) => setResults(response.data.results))
      .catch(() => setActionError('Unable to refresh results'));
  };

  const runAction = async (
    result: ResultRecord,
    action: 'submit' | 'approve' | 'publish' | 'withhold' | 'correct',
  ) => {
    setActionLoading(true);
    setActionError('');
    try {
      if (action === 'withhold') {
        const reason = window.prompt('Reason for withholding this result');
        if (!reason?.trim()) return;
        await api.post(`/results/${result.id}/withhold`, {
          reason: reason.trim(),
        });
      } else if (action === 'correct') {
        const scores = window.prompt(
          'Enter corrected assessment and exam scores separated by a comma',
          `${result.assessmentScore}, ${result.examinationScore}`,
        );
        if (!scores) return;
        const [assessmentScore, examinationScore] = scores
          .split(',')
          .map((score) => Number(score.trim()));
        if (
          scores.split(',').length !== 2 ||
          !Number.isFinite(assessmentScore) ||
          !Number.isFinite(examinationScore)
        ) {
          setActionError('Enter two valid scores separated by a comma');
          return;
        }
        const reason = window.prompt('Reason for this correction');
        if (!reason?.trim()) return;
        await api.patch(`/results/${result.id}`, {
          assessmentScore,
          examinationScore,
          reason: reason.trim(),
        });
      } else {
        await api.post(`/results/${result.id}/${action}`);
      }
      reloadResults();
    } catch {
      setActionError(`Unable to ${action} this result`);
    } finally {
      setActionLoading(false);
    }
  };

  const average =
    results.length === 0
      ? 0
      : results.reduce((sum, result) => sum + result.totalScore, 0) /
        results.length;
  const published = results.filter(
    (result) => result.status === 'PUBLISHED',
  ).length;
  const attemptedCredits =
    selectedPeriod?.results.reduce(
      (sum, result) => sum + result.creditUnits,
      0,
    ) ?? 0;
  const earnedCredits =
    selectedPeriod?.results.reduce(
      (sum, result) =>
        sum + (result.grade === 'F' ? 0 : result.creditUnits),
      0,
    ) ?? 0;

  const openStatement = () => {
    if (!selectedPeriod) return;
    setSearchParams({ period: selectedPeriod.key }, { replace: true });
    setStatementOpen(true);
  };

  const downloadSemesterCsv = () => {
    if (!selectedPeriod) return;

    const escapeCsv = (value: string | number) =>
      `"${String(value).replaceAll('"', '""')}"`;
    const rows = [
      ['Course Code', 'Course Title', 'Credit Units', 'Assessment', 'Exam', 'Total', 'Grade'],
      ...selectedPeriod.results.map((result) => [
        result.courseCode,
        result.courseTitle,
        result.creditUnits,
        result.assessmentScore,
        result.examinationScore,
        result.totalScore,
        result.grade,
      ]),
    ];
    const csv = rows
      .map((row) => row.map((value) => escapeCsv(value)).join(','))
      .join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `result-${studentProfile?.matricule ?? 'student'}-${selectedPeriod.academicYear.replaceAll('/', '-')}-${selectedPeriod.semester.replaceAll(' ', '-')}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="dashboard-layout">
      <Sidebar />

      <main className="dashboard-main">
        <Topbar />

        <div className="dashboard-content">
          <section className="page-heading">
            <div>
              <h1>{user?.role === 'STUDENT' ? 'My Results' : 'Results Management'}</h1>
              <p>
                {user?.role === 'STUDENT'
                  ? 'View published grades and semester statements.'
                  : 'Review assessments, examinations, approvals and publications.'}
              </p>
            </div>
          </section>

          <section className="student-summary results-summary">
            <div>
              <span>Result Records</span>
              <strong>{results.length}</strong>
            </div>
            <div>
              <span>Average Score</span>
              <strong>{average.toFixed(1)}%</strong>
            </div>
            <div>
              <span>Published</span>
              <strong>{published}</strong>
            </div>
          </section>

          {user?.role === 'STUDENT' && (
            <>
              <section className="student-summary results-summary">
                <div>
                  <span>Current Semester GPA</span>
                  <strong>{(gpa?.gpa ?? 0).toFixed(2)}</strong>
                </div>
                <div>
                  <span>Cumulative GPA</span>
                  <strong>{(cgpa?.gpa ?? 0).toFixed(2)}</strong>
                </div>
                <div>
                  <span>Completed Credits</span>
                  <strong>{cgpa?.totalCredits ?? 0}</strong>
                </div>
              </section>

              <section className="student-panel semester-preview-controls">
                <div className="panel-heading">
                  <h3>Semester Result Statement</h3>
                  <span>Preview your published results before printing or saving as PDF.</span>
                </div>
                {semesterPeriods.length === 0 ? (
                  <p className="profile-note">
                    A statement will be available when results are published.
                  </p>
                ) : (
                  <div className="semester-preview-actions">
                    <label className="form-field" htmlFor="semester-period">
                      <span>Select semester</span>
                      <select
                        id="semester-period"
                        value={selectedPeriodKey}
                        onChange={(event) =>
                          setSearchParams(
                            { period: event.target.value },
                            { replace: true },
                          )
                        }
                      >
                        {semesterPeriods.map((period) => (
                          <option key={period.key} value={period.key}>
                            {period.semester} · {period.academicYear}
                          </option>
                        ))}
                      </select>
                    </label>
                    <button
                      className="primary-button"
                      type="button"
                      onClick={openStatement}
                    >
                      Preview Statement
                    </button>
                  </div>
                )}
              </section>
            </>
          )}

          {user?.role === 'STUDENT' &&
            statementOpen &&
            selectedPeriod &&
            studentProfile && (
              <section className="student-panel semester-statement printable-result">
                <div className="statement-toolbar no-print">
                  <button
                    className="cancel-button"
                    type="button"
                    onClick={() => setStatementOpen(false)}
                  >
                    Close Preview
                  </button>
                  <button
                    className="cancel-button"
                    type="button"
                    onClick={downloadSemesterCsv}
                  >
                    Download CSV
                  </button>
                  <button
                    className="primary-button"
                    type="button"
                    onClick={() => window.print()}
                  >
                    Print / Save PDF
                  </button>
                </div>

                <div className="statement-paper">
                  <header className="statement-header">
                    <div className="statement-student-details">
                      <p>
                        <strong>Name:</strong> {studentProfile.firstName}{' '}
                        {studentProfile.lastName}
                      </p>
                      <p>
                        <strong>Matric No:</strong> {studentProfile.matricule}
                      </p>
                      <p>
                        <strong>Major:</strong> {studentProfile.programme}
                      </p>
                      <p>
                        <strong>Level:</strong>{' '}
                        {studentProfile.level.replaceAll('_', ' ')}
                      </p>
                    </div>

                    <div className="statement-institution">
                      <BrandLogo className="statement-logo" />
                      <p className="statement-tagline">
                        Igniting Minds · Inspiring Future
                      </p>
                    </div>

                    <div className="statement-student-details statement-right-details">
                      <p>
                        <strong>Department:</strong> {studentProfile.department}
                      </p>
                      <p>
                        <strong>Semester:</strong> {selectedPeriod.semester}
                      </p>
                      <p>
                        <strong>Academic Year:</strong>{' '}
                        {selectedPeriod.academicYear}
                      </p>
                    </div>
                  </header>

                  <h2 className="statement-institution-name">
                    SOLIDARITY HIGHER INSTITUTION OF BUSINESS SCIENCE AND
                    TECHNOLOGY
                  </h2>
                  <h3 className="statement-title">Semester Results</h3>

                  <div className="table-wrapper statement-table-wrapper">
                    <table className="student-table statement-table">
                      <thead>
                        <tr>
                          <th>S/N</th>
                          <th>Course Code</th>
                          <th>Course Title</th>
                          <th>CV</th>
                          <th>CA</th>
                          <th>Exam</th>
                          <th>Total</th>
                          <th>Grade</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedPeriod.results.map((result, index) => (
                          <tr key={result.id}>
                            <td>{index + 1}</td>
                            <td>{result.courseCode}</td>
                            <td>{result.courseTitle}</td>
                            <td>{result.creditUnits}</td>
                            <td>{result.assessmentScore}</td>
                            <td>{result.examinationScore}</td>
                            <td>{result.totalScore}</td>
                            <td>{result.grade}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="statement-summary">
                    <strong>Attempted Credit: {attemptedCredits}</strong>
                    <strong>Credit Earned: {earnedCredits}</strong>
                    <strong>
                      GPA: {(selectedSemesterGpa?.gpa ?? 0).toFixed(2)} / 5.00
                    </strong>
                  </div>

                  <footer className="statement-footer">
                    Official published result · Reference: {studentProfile.matricule} ·{' '}
                    {selectedPeriod.academicYear}
                  </footer>
                </div>
              </section>
            )}

          {actionError && (
            <div
              className="login-error"
              role="alert"
              style={{ marginBottom: 22 }}
            >
              {actionError}
            </div>
          )}

          <section className="student-panel">
            {loading ? (
              <div className="empty-state">
                <strong>Loading results...</strong>
              </div>
            ) : error ? (
              <div className="login-error" role="alert">
                {error}
              </div>
            ) : results.length === 0 ? (
              <div className="empty-state">
                <strong>No results available</strong>
                <p>Published results will appear here.</p>
              </div>
            ) : (
              <div className="table-wrapper">
                <table className="student-table">
                  <thead>
                    <tr>
                      <th>Course</th>
                      <th>Session</th>
                      <th>CA</th>
                      <th>Exam</th>
                      <th>Total</th>
                      <th>Grade</th>
                      <th>Points</th>
                      <th>Status</th>
                      {user?.role !== 'STUDENT' && <th>Actions</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {results.map((result) => (
                      <tr key={result.id}>
                        <td>
                          <strong>{result.courseCode}</strong>
                          <span className="student-email">
                            {result.courseTitle}
                          </span>
                        </td>
                        <td>
                          {result.academicYear}
                          <span className="student-email">
                            {result.semester}
                          </span>
                        </td>
                        <td>{result.assessmentScore}%</td>
                        <td>{result.examinationScore}%</td>
                        <td>{result.totalScore}%</td>
                        <td>
                          <strong>{result.grade}</strong>
                        </td>
                        <td>{result.gradePoints}</td>
                        <td>
                          <span className="status-badge active">
                            {result.status}
                          </span>
                        </td>
                        {user?.role !== 'STUDENT' && (
                          <td>
                            {result.status === 'DRAFT' && (
                              <button
                                className="primary-button"
                                disabled={actionLoading}
                                onClick={() => runAction(result, 'submit')}
                              >
                                Submit
                              </button>
                            )}
                            {result.status === 'SUBMITTED' &&
                              [
                                'SUPER_ADMIN',
                                'ADMIN',
                                'HOD',
                                'REGISTRAR',
                              ].includes(user?.role ?? '') && (
                                <button
                                  className="primary-button"
                                  disabled={actionLoading}
                                  onClick={() => runAction(result, 'approve')}
                                >
                                  Approve
                                </button>
                              )}
                            {result.status === 'APPROVED' &&
                              ['SUPER_ADMIN', 'ADMIN', 'REGISTRAR'].includes(
                                user?.role ?? '',
                              ) && (
                                <button
                                  className="primary-button"
                                  disabled={actionLoading}
                                  onClick={() => runAction(result, 'publish')}
                                >
                                  Publish
                                </button>
                              )}
                            {result.status !== 'PUBLISHED' &&
                              result.status !== 'WITHHELD' &&
                              ['SUPER_ADMIN', 'ADMIN', 'REGISTRAR'].includes(
                                user?.role ?? '',
                              ) && (
                                <button
                                  className="cancel-button"
                                  style={{ marginLeft: 8 }}
                                  disabled={actionLoading}
                                  onClick={() => runAction(result, 'withhold')}
                                >
                                  Withhold
                                </button>
                              )}
                            {result.status !== 'PUBLISHED' &&
                              ['SUPER_ADMIN', 'ADMIN', 'LECTURER'].includes(
                                user?.role ?? '',
                              ) && (
                                <button
                                  className="cancel-button"
                                  style={{ marginLeft: 8 }}
                                  disabled={actionLoading}
                                  onClick={() => runAction(result, 'correct')}
                                >
                                  Correct
                                </button>
                              )}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
