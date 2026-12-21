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

export default function ExaminationsPage() {
  const { user } = useAuth();
  const [examinations, setExaminations] = useState<
    ExaminationRecord[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [selectedId, setSelectedId] = useState('');
  const [marksText, setMarksText] = useState('');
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
    setLoading(true);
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

  const canManage = user?.role !== 'STUDENT';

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

  const enterMarks = async (event: FormEvent) => {
    event.preventDefault();
    setActionLoading(true);
    setActionError('');
    try {
      const marks = marksText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const [studentId, assessmentScore, examinationScore, comment] =
            line.split('|').map((value) => value.trim());
          return {
            studentId,
            assessmentScore: Number(assessmentScore),
            examinationScore: Number(examinationScore),
            comment: comment || undefined,
          };
        });

      await api.post(`/examinations/${selectedId}/marks`, { marks });
      setSelectedId('');
      setMarksText('');
      loadExaminations();
    } catch {
      setActionError(
        'Unable to save marks. Use one line: studentId|assessment|exam|comment',
      );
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
            {canManage && (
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

          {selectedId && (
            <section className="student-panel" style={{ marginBottom: 22 }}>
              <form onSubmit={enterMarks}>
                <div className="panel-heading">
                  <h3>Enter Examination Marks</h3>
                  <span>
                    One entry per line: studentId|assessment|exam|comment
                  </span>
                </div>
                <div className="form-field" style={{ margin: '18px 0' }}>
                  <textarea
                    rows={8}
                    value={marksText}
                    onChange={(event) => setMarksText(event.target.value)}
                    style={{ width: '100%', padding: 12 }}
                    required
                  />
                </div>
                <div className="form-actions">
                  <button
                    type="button"
                    className="cancel-button"
                    onClick={() => setSelectedId('')}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="primary-button"
                    disabled={actionLoading}
                  >
                    Save Marks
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
                      {canManage && <th>Actions</th>}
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
                        {canManage && (
                          <td>
                            {examination.status === 'DRAFT' ||
                            examination.status === 'REJECTED' ? (
                              <button
                                className="cancel-button"
                                onClick={() => setSelectedId(examination.id)}
                              >
                                Marks
                              </button>
                            ) : null}
                            {(examination.status === 'DRAFT' ||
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
                            {examination.status === 'SUBMITTED' && (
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
