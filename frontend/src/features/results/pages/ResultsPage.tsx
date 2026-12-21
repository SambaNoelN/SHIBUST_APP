import { useEffect, useState } from "react";

import Sidebar from "../../../components/layout/Sidebar";
import Topbar from "../../../components/layout/Topbar";
import api from "../../../services/api";
import { useAuth } from "../../auth/AuthContext";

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
}

interface AcademicSummary {
  gpa: number;
  totalCredits: number;
  courseCount: number;
}

export default function ResultsPage() {
  const { user } = useAuth();
  const [results, setResults] = useState<ResultRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [gpa, setGpa] = useState<AcademicSummary | null>(null);
  const [cgpa, setCgpa] = useState<AcademicSummary | null>(null);

  useEffect(() => {
    const endpoint = user?.role === "STUDENT" ? "/results/me" : "/results";

    const showResults = (resultsResponse: {
      data: { results: ResultRecord[] };
    }) => {
      setResults(resultsResponse.data.results);
    };

    if (user?.role === "STUDENT") {
      Promise.all([
        api.get<{ results: ResultRecord[] }>(endpoint),
        api.get<{
          semesters: Array<{
            academicYear: string;
            semester: string;
            gpa: number;
            totalCredits: number;
            courseCount: number;
          }>;
        }>("/academic-records/me/gpa"),
        api.get<AcademicSummary>("/academic-records/me/cgpa"),
      ])
        .then(([resultsResponse, gpaResponse, cgpaResponse]) => {
          showResults(resultsResponse);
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
        })
        .catch(() => setError("Unable to load results and academic summary"))
        .finally(() => setLoading(false));
    } else {
      api
        .get<{ results: ResultRecord[] }>(endpoint)
        .then(showResults)
        .catch(() => setError("Unable to load results"))
        .finally(() => setLoading(false));
    }
  }, [user?.role]);

  const reloadResults = () => {
    const endpoint = user?.role === "STUDENT" ? "/results/me" : "/results";
    api
      .get<{ results: ResultRecord[] }>(endpoint)
      .then((response) => setResults(response.data.results))
      .catch(() => setActionError("Unable to refresh results"));
  };

  const runAction = async (
    result: ResultRecord,
    action: "submit" | "approve" | "publish" | "withhold" | "correct",
  ) => {
    setActionLoading(true);
    setActionError("");
    try {
      if (action === "withhold") {
        const reason = window.prompt("Reason for withholding this result");
        if (!reason?.trim()) return;
        await api.post(`/results/${result.id}/withhold`, {
          reason: reason.trim(),
        });
      } else if (action === "correct") {
        const scores = window.prompt(
          "Enter corrected assessment and exam scores separated by a comma",
          `${result.assessmentScore}, ${result.examinationScore}`,
        );
        if (!scores) return;
        const [assessmentScore, examinationScore] = scores
          .split(",")
          .map((score) => Number(score.trim()));
        if (
          scores.split(",").length !== 2 ||
          !Number.isFinite(assessmentScore) ||
          !Number.isFinite(examinationScore)
        ) {
          setActionError("Enter two valid scores separated by a comma");
          return;
        }
        const reason = window.prompt("Reason for this correction");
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
    (result) => result.status === "PUBLISHED",
  ).length;

  return (
    <div className="dashboard-layout">
      <Sidebar />

      <main className="dashboard-main">
        <Topbar />

        <div className="dashboard-content">
          <section className="page-heading">
            <div>
              <h1>Results Management</h1>
              <p>
                Review assessments, examinations, approvals and publications.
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

          {user?.role === "STUDENT" && (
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
                      <th>Assessment</th>
                      <th>Exam</th>
                      <th>Total</th>
                      <th>Grade</th>
                      <th>Points</th>
                      <th>Status</th>
                      {user?.role !== "STUDENT" && <th>Actions</th>}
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
                        {user?.role !== "STUDENT" && (
                          <td>
                            {result.status === "DRAFT" && (
                              <button
                                className="primary-button"
                                disabled={actionLoading}
                                onClick={() => runAction(result, "submit")}
                              >
                                Submit
                              </button>
                            )}
                            {result.status === "SUBMITTED" &&
                              [
                                "SUPER_ADMIN",
                                "ADMIN",
                                "HOD",
                                "REGISTRAR",
                              ].includes(user?.role ?? "") && (
                                <button
                                  className="primary-button"
                                  disabled={actionLoading}
                                  onClick={() => runAction(result, "approve")}
                                >
                                  Approve
                                </button>
                              )}
                            {result.status === "APPROVED" &&
                              ["SUPER_ADMIN", "ADMIN", "REGISTRAR"].includes(
                                user?.role ?? "",
                              ) && (
                                <button
                                  className="primary-button"
                                  disabled={actionLoading}
                                  onClick={() => runAction(result, "publish")}
                                >
                                  Publish
                                </button>
                              )}
                            {result.status !== "PUBLISHED" &&
                              result.status !== "WITHHELD" &&
                              ["SUPER_ADMIN", "ADMIN", "REGISTRAR"].includes(
                                user?.role ?? "",
                              ) && (
                                <button
                                  className="cancel-button"
                                  style={{ marginLeft: 8 }}
                                  disabled={actionLoading}
                                  onClick={() => runAction(result, "withhold")}
                                >
                                  Withhold
                                </button>
                              )}
                            {result.status !== "PUBLISHED" &&
                              ["SUPER_ADMIN", "ADMIN", "LECTURER"].includes(
                                user?.role ?? "",
                              ) && (
                                <button
                                  className="cancel-button"
                                  style={{ marginLeft: 8 }}
                                  disabled={actionLoading}
                                  onClick={() => runAction(result, "correct")}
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
