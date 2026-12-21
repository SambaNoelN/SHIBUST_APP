import { useEffect, useState, type FormEvent } from 'react';

import Sidebar from '../../../components/layout/Sidebar';
import Topbar from '../../../components/layout/Topbar';
import api from '../../../services/api';
import { useAuth } from '../../auth/AuthContext';

interface ExaminationRecord {
  id: string;
  title: string;
  courseCode: string;
  courseTitle: string;
  academicYear: string;
  semester: string;
  examinationDate: string;
  creditUnits: number;
  status: string;
  markCount: number;
  rejectionReason: string | null;
}

interface ExaminationStudent {
  id: string;
  matricule: string;
  firstName: string;
  lastName: string;
  department: string;
  programme: string;
  level: string;
}

interface PersistedMark {
  studentId: string;
  assessmentScore: number;
  examinationScore: number;
}

interface MarkInput {
  assessmentScore: string;
  examinationScore: string;
}

type AcademicLevel =
  | 'LEVEL_100'
  | 'LEVEL_200'
  | 'LEVEL_300'
  | 'LEVEL_400';

const academicLevels: AcademicLevel[] = [
  'LEVEL_100',
  'LEVEL_200',
  'LEVEL_300',
  'LEVEL_400',
];

export default function ExaminationsPage() {
  const { user } = useAuth();
  const [examinations, setExaminations] = useState<
    ExaminationRecord[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [selectedId, setSelectedId] = useState('');
  const [selectedLevel, setSelectedLevel] = useState('');
  const [levelStudents, setLevelStudents] = useState<
    ExaminationStudent[]
  >([]);
  const [marks, setMarks] = useState<Record<string, MarkInput>>({});
  const [marksLoading, setMarksLoading] = useState(false);
  const [actionError, setActionError] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const [form, setForm] = useState({
    title: '',
    courseId: '',
    courseCode: '',
    courseTitle: '',
    academicYear: '',
    semester: '',
    examinationDate: '',
    creditUnits: '3',
  });

  const loadExaminations = () => {
    api
      .get<{ examinations: ExaminationRecord[] }>('/examinations')
      .then((response) =>
        setExaminations(response.data.examinations),
      )
      .catch(() => setError('Unable to load examinations'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadExaminations();
  }, []);

  const canCreate = [
    'SUPER_ADMIN',
    'ADMIN',
    'REGISTRAR',
    'LECTURER',
  ].includes(user?.role ?? '');
  const canEnterMarks = [
    'SUPER_ADMIN',
    'ADMIN',
    'LECTURER',
  ].includes(user?.role ?? '');
  const canReviewMarks = [
    'SUPER_ADMIN',
    'ADMIN',
    'HOD',
  ].includes(user?.role ?? '');
  const canActOnExaminations = canEnterMarks || canReviewMarks;

  const createExamination = async (
    event: FormEvent,
  ) => {
    event.preventDefault();
    setActionLoading(true);
    setActionError('');
    try {
      await api.post('/examinations', {
        ...form,
        creditUnits: Number(form.creditUnits),
      });
      setShowCreate(false);
      setForm({
        title: '',
        courseId: '',
        courseCode: '',
        courseTitle: '',
        academicYear: '',
        semester: '',
        examinationDate: '',
        creditUnits: '3',
      });
      loadExaminations();
    } catch {
      setActionError('Unable to create examination');
    } finally {
      setActionLoading(false);
    }
  };

  const openMarks = async (id: string) => {
    setSelectedId(id);
    setSelectedLevel('');
    setLevelStudents([]);
    setMarks({});
    setActionError('');
    setMarksLoading(true);
    try {
      const response = await api.get<{ marks: PersistedMark[] }>(
        `/examinations/${id}/marks`,
      );
      setMarks(
        Object.fromEntries(
          response.data.marks.map((mark) => [
            mark.studentId,
            {
              assessmentScore: `${mark.assessmentScore}`,
              examinationScore: `${mark.examinationScore}`,
            },
          ]),
        ),
      );
    } catch {
      setActionError('Unable to load previously entered marks');
      setSelectedId('');
    } finally {
      setMarksLoading(false);
    }
  };

  const loadLevelStudents = async (level: string) => {
    setSelectedLevel(level);
    setLevelStudents([]);
    setActionError('');
    if (!selectedId || !level) return;

    setMarksLoading(true);
    try {
      const response = await api.get<{
        students: ExaminationStudent[];
      }>(`/examinations/${selectedId}/students`, {
        params: { level },
      });
      setLevelStudents(response.data.students);
    } catch {
      setActionError('Unable to load students for this level');
    } finally {
      setMarksLoading(false);
    }
  };

  const updateMark = (
    studentId: string,
    field: keyof MarkInput,
    value: string,
  ) => {
    setMarks((current) => ({
      ...current,
      [studentId]: {
        assessmentScore: current[studentId]?.assessmentScore ?? '',
        examinationScore: current[studentId]?.examinationScore ?? '',
        [field]: value,
      },
    }));
  };

  const enterMarks = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setActionLoading(true);
    setActionError('');
    try {
      const markEntries = levelStudents.map((student) => {
        const studentMarks = marks[student.id];
        return {
          studentId: student.id,
          assessmentScore: Number(studentMarks?.assessmentScore),
          examinationScore: Number(studentMarks?.examinationScore),
        };
      });
      if (
        markEntries.some(
          (mark) =>
            !Number.isFinite(mark.assessmentScore) ||
            !Number.isFinite(mark.examinationScore) ||
            mark.assessmentScore < 0 ||
            mark.assessmentScore > 100 ||
            mark.examinationScore < 0 ||
            mark.examinationScore > 100,
        )
      ) {
        setActionError('Enter CA and examination marks from 0 to 100 for every student.');
        return;
      }

      await api.post(`/examinations/${selectedId}/marks`, {
        level: selectedLevel,
        marks: markEntries,
      });
      setSelectedId('');
      setSelectedLevel('');
      setLevelStudents([]);
      setMarks({});
      loadExaminations();
    } catch {
      setActionError('Unable to save marks for this level');
    } finally {
      setActionLoading(false);
    }
  };

  const runAction = async (
    id: string,
    action: 'submit' | 'approve' | 'reject',
  ) => {
    setActionLoading(true);
    setActionError('');
    try {
      if (action === 'reject') {
        const reason = window.prompt('Reason for rejection');
        if (!reason) return;
        await api.post(`/examinations/${id}/reject`, { reason });
      } else {
        await api.post(`/examinations/${id}/${action}`);
      }
      loadExaminations();
    } catch {
      setActionError(`Unable to ${action} examination`);
    } finally {
      setActionLoading(false);
    }
  };

  const approved = examinations.filter(
    (examination) => examination.status === 'APPROVED',
  ).length;
  const submitted = examinations.filter(
    (examination) => examination.status === 'SUBMITTED',
  ).length;

  return (
    <div className="dashboard-layout">
      <Sidebar />

      <main className="dashboard-main">
        <Topbar />

        <div className="dashboard-content">
          <section className="page-heading">
            <div>
              <h1>Examination Management</h1>
              <p>
                Create examinations and manage assessment and
                examination marks.
              </p>
            </div>
            {canCreate && (
              <button
                className="primary-button"
                onClick={() => setShowCreate((value) => !value)}
              >
                + Create Examination
              </button>
            )}
          </section>

          {showCreate && (
            <section className="student-panel" style={{ marginBottom: 22 }}>
              <form className="form-grid" onSubmit={createExamination}>
                {[
                  ['title', 'Title', 'text'],
                  ['courseId', 'Course ID', 'text'],
                  ['courseCode', 'Course Code', 'text'],
                  ['courseTitle', 'Course Title', 'text'],
                  ['academicYear', 'Academic Year', 'text'],
                  ['semester', 'Semester', 'text'],
                  ['examinationDate', 'Examination Date', 'date'],
                  ['creditUnits', 'Credit Units', 'number'],
                ].map(([name, label, type]) => (
                  <div className="form-field" key={name}>
                    <label>{label}</label>
                    <input
                      type={type}
                      required
                      value={form[name as keyof typeof form]}
                      onChange={(event) =>
                        setForm((value) => ({
                          ...value,
                          [name]: event.target.value,
                        }))
                      }
                    />
                  </div>
                ))}
                <div className="form-actions" style={{ gridColumn: '1 / -1' }}>
                  <button
                    type="button"
                    className="cancel-button"
                    onClick={() => setShowCreate(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="primary-button"
                    disabled={actionLoading}
                  >
                    Create
                  </button>
                </div>
              </form>
            </section>
          )}

          {selectedId && canEnterMarks && (
            <section className="student-panel" style={{ marginBottom: 22 }}>
              <form onSubmit={enterMarks}>
                <div className="panel-heading">
                  <h3>Enter Examination Marks</h3>
                  <span>
                    {examinations.find(
                      (examination) => examination.id === selectedId,
                    )?.courseCode ?? 'Examination'}{' '}
                    · marks remain a draft until submitted
                  </span>
                </div>

                <div className="form-field level-filter-field">
                  <label htmlFor="examination-level">
                    Filter students by level
                  </label>
                  <select
                    id="examination-level"
                    value={selectedLevel}
                    onChange={(event) =>
                      void loadLevelStudents(event.target.value)
                    }
                    disabled={marksLoading || actionLoading}
                    required
                  >
                    <option value="">Select a level</option>
                    {academicLevels.map((level) => (
                      <option key={level} value={level}>
                        {level.replace('LEVEL_', 'Level ')}
                      </option>
                    ))}
                  </select>
                </div>

                {marksLoading ? (
                  <div className="empty-state">
                    <strong>Loading students and marks...</strong>
                  </div>
                ) : !selectedLevel ? (
                  <div className="empty-state">
                    <p>Select a level to show its currently enrolled students.</p>
                  </div>
                ) : levelStudents.length === 0 ? (
                  <div className="empty-state">
                    <strong>No currently enrolled students at this level</strong>
                  </div>
                ) : (
                  <>
                    <p className="marks-entry-note">
                      Enter both scores for every student. Scores must be from
                      0 to 100. Saving keeps this examination in draft.
                    </p>
                    <div className="table-wrapper">
                      <table className="student-table marks-entry-table">
                        <thead>
                          <tr>
                            <th>Student</th>
                            <th>Matricule</th>
                            <th>CA Mark</th>
                            <th>Examination Mark</th>
                          </tr>
                        </thead>
                        <tbody>
                          {levelStudents.map((student) => (
                            <tr key={student.id}>
                              <td>
                                <strong>
                                  {student.firstName} {student.lastName}
                                </strong>
                                <span className="student-email">
                                  {student.department} · {student.programme}
                                </span>
                              </td>
                              <td>{student.matricule}</td>
                              <td>
                                <input
                                  className="mark-score-input"
                                  aria-label={`CA mark for ${student.firstName} ${student.lastName}`}
                                  type="number"
                                  min="0"
                                  max="100"
                                  step="0.01"
                                  required
                                  value={
                                    marks[student.id]?.assessmentScore ?? ''
                                  }
                                  onChange={(event) =>
                                    updateMark(
                                      student.id,
                                      'assessmentScore',
                                      event.target.value,
                                    )
                                  }
                                />
                              </td>
                              <td>
                                <input
                                  className="mark-score-input"
                                  aria-label={`Examination mark for ${student.firstName} ${student.lastName}`}
                                  type="number"
                                  min="0"
                                  max="100"
                                  step="0.01"
                                  required
                                  value={
                                    marks[student.id]?.examinationScore ?? ''
                                  }
                                  onChange={(event) =>
                                    updateMark(
                                      student.id,
                                      'examinationScore',
                                      event.target.value,
                                    )
                                  }
                                />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}

                <div className="form-actions marks-form-actions">
                  <button
                    type="button"
                    className="cancel-button"
                    onClick={() => {
                      setSelectedId('');
                      setSelectedLevel('');
                      setLevelStudents([]);
                      setMarks({});
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="primary-button"
                    disabled={
                      actionLoading ||
                      marksLoading ||
                      levelStudents.length === 0
                    }
                  >
                    Save Draft Marks
                  </button>
                </div>
              </form>
            </section>
          )}

          {actionError && (
            <div className="login-error" role="alert" style={{ marginBottom: 22 }}>
              {actionError}
            </div>
          )}

          <section className="student-summary results-summary">
            <div>
              <span>Total Examinations</span>
              <strong>{examinations.length}</strong>
            </div>
            <div>
              <span>Awaiting Approval</span>
              <strong>{submitted}</strong>
            </div>
            <div>
              <span>Approved</span>
              <strong>{approved}</strong>
            </div>
          </section>

          <section className="student-panel">
            {loading ? (
              <div className="empty-state">
                <strong>Loading examinations...</strong>
              </div>
            ) : error ? (
              <div className="login-error" role="alert">
                {error}
              </div>
            ) : examinations.length === 0 ? (
              <div className="empty-state">
                <strong>No examinations available</strong>
                <p>Create an examination to begin entering marks.</p>
              </div>
            ) : (
              <div className="table-wrapper">
                <table className="student-table">
                  <thead>
                    <tr>
                      <th>Examination</th>
                      <th>Course</th>
                      <th>Session</th>
                      <th>Date</th>
                      <th>Marks</th>
                      <th>Status</th>
                      {canActOnExaminations && <th>Actions</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {examinations.map((examination) => (
                      <tr key={examination.id}>
                        <td>
                          <strong>{examination.title}</strong>
                          {examination.rejectionReason && (
                            <span className="student-email">
                              Rejected: {examination.rejectionReason}
                            </span>
                          )}
                        </td>
                        <td>
                          <strong>{examination.courseCode}</strong>
                          <span className="student-email">
                            {examination.courseTitle}
                          </span>
                        </td>
                        <td>
                          {examination.academicYear}
                          <span className="student-email">
                            {examination.semester}
                          </span>
                        </td>
                        <td>
                          {new Date(
                            examination.examinationDate,
                          ).toLocaleDateString()}
                        </td>
                        <td>{examination.markCount}</td>
                        <td>
                          <span className="status-badge active">
                            {examination.status}
                          </span>
                        </td>
                        {canActOnExaminations && (
                          <td>
                            {canEnterMarks &&
                            (examination.status === 'DRAFT' ||
                              examination.status === 'REJECTED') ? (
                              <button
                                className="cancel-button"
                                onClick={() => void openMarks(examination.id)}
                                disabled={actionLoading || marksLoading}
                              >
                                Marks
                              </button>
                            ) : null}
                            {canEnterMarks &&
                              (examination.status === 'DRAFT' ||
                                examination.status === 'REJECTED') &&
                              examination.markCount > 0 && (
                                <button
                                  className="primary-button"
                                  style={{ marginLeft: 8 }}
                                  onClick={() =>
                                    runAction(examination.id, 'submit')
                                  }
                                  disabled={actionLoading}
                                >
                                  Submit
                                </button>
                              )}
                            {canReviewMarks &&
                              examination.status === 'SUBMITTED' && (
                              <>
                                <button
                                  className="primary-button"
                                  onClick={() =>
                                    runAction(examination.id, 'approve')
                                  }
                                  disabled={actionLoading}
                                >
                                  Approve
                                </button>
                                <button
                                  className="cancel-button"
                                  style={{ marginLeft: 8 }}
                                  onClick={() =>
                                    runAction(examination.id, 'reject')
                                  }
                                  disabled={actionLoading}
                                >
                                  Reject
                                </button>
                              </>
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
