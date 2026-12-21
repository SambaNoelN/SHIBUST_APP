import { useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";

import BrandLogo from "../../../components/BrandLogo";
import Sidebar from "../../../components/layout/Sidebar";
import Topbar from "../../../components/layout/Topbar";
import api from "../../../services/api";
import { useAuth } from "../../auth/AuthContext";

interface StudentProfile {
  id: string;
  matricule: string;
  firstName: string;
  lastName: string;
  middleName: string | null;
  email: string;
  profilePhotoUrl: string | null;
  gender: string;
  dateOfBirth: string;
  phone: string;
  department: string;
  programme: string;
  level: string;
  admissionYear: number;
  isCurrentlyEnrolled: boolean;
  accountStatus: string;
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

interface PublishedResult {
  id: string;
  courseCode: string;
  courseTitle: string;
  academicYear: string;
  semester: string;
  totalScore: number;
  grade: string;
  creditUnits: number;
  status: string;
}

interface AssignedLecturer {
  id: string;
  email: string;
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Not available"
    : date.toLocaleDateString(undefined, {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
}

export default function StudentProfilePage() {
  const { user } = useAuth();
  const { studentId } = useParams();
  const isStudentView = user?.role === "STUDENT" && !studentId;
  const canViewSelectedStudent =
    Boolean(studentId) &&
    ["SUPER_ADMIN", "ADMIN", "REGISTRAR"].includes(user?.role ?? "");
  const canViewProfile = isStudentView || canViewSelectedStudent;
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [cgpa, setCgpa] = useState<AcademicSummary | null>(null);
  const [latestGpa, setLatestGpa] = useState<SemesterGpa | null>(null);
  const [publishedResults, setPublishedResults] = useState<PublishedResult[]>(
    [],
  );
  const [lecturers, setLecturers] = useState<AssignedLecturer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!canViewProfile) return;
    const profileEndpoint = studentId
      ? `/students/${studentId}`
      : "/students/me";
    const academicEndpoint = studentId
      ? `/academic-records/student/${studentId}`
      : "/academic-records/me";
    const resultsEndpoint = studentId
      ? `/results/student/${studentId}`
      : "/results/me";
    const lecturersEndpoint = studentId
      ? `/results/student/${studentId}/lecturers`
      : "/results/me/lecturers";

    let active = true;
    Promise.all([
      api.get<{ student: StudentProfile }>(profileEndpoint),
      api.get<AcademicSummary>(`${academicEndpoint}/cgpa`),
      api.get<{ semesters: SemesterGpa[] }>(`${academicEndpoint}/gpa`),
      api.get<{ results: PublishedResult[] }>(resultsEndpoint),
      api.get<{ lecturers: AssignedLecturer[] }>(lecturersEndpoint),
    ])
      .then(
        ([
          profileResponse,
          cgpaResponse,
          gpaResponse,
          resultsResponse,
          lecturersResponse,
        ]) => {
          if (!active) return;
          setProfile(profileResponse.data.student);
          setCgpa(cgpaResponse.data);
          setLatestGpa(gpaResponse.data.semesters[0] ?? null);
          setPublishedResults(
            resultsResponse.data.results.filter(
              (result) => result.status === "PUBLISHED",
            ),
          );
          setLecturers(lecturersResponse.data.lecturers);
        },
      )
      .catch(() => {
        if (active) setError("Unable to load your student profile");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [canViewProfile, studentId]);

  if (!canViewProfile) {
    return <Navigate to="/" replace />;
  }

  const fullName = profile
    ? [profile.firstName, profile.middleName, profile.lastName]
        .filter(Boolean)
        .join(" ")
    : "";
  const initials = profile
    ? `${profile.firstName[0] ?? ""}${profile.lastName[0] ?? ""}`
    : "";
  const earnedCredits = publishedResults.reduce(
    (total, result) => total + (result.grade === "F" ? 0 : result.creditUnits),
    0,
  );

  return (
    <div className="dashboard-layout">
      <Sidebar />

      <main className="dashboard-main">
        <Topbar />

        <div className="dashboard-content">
          <section className="page-heading profile-page-heading">
            <div>
              <span className="profile-eyebrow">STUDENT PROFILE</span>
              <h1>{isStudentView ? "My Profile" : "Student Profile"}</h1>
              <p>
                {isStudentView
                  ? "Your identity, academic standing and published results."
                  : "Student identity, academic standing and published results."}
              </p>
            </div>
            {isStudentView ? (
              <Link
                className="primary-button profile-results-link"
                to="/results"
              >
                View Results
              </Link>
            ) : (
              <Link className="cancel-button" to="/students">
                Back to Students
              </Link>
            )}
          </section>

          {loading ? (
            <section className="student-panel empty-state">
              <strong>Loading your profile...</strong>
            </section>
          ) : error || !profile ? (
            <div className="login-error" role="alert">
              {error || "Student profile not found"}
            </div>
          ) : (
            <>
              <section className="profile-hero">
                <div className="profile-avatar" aria-hidden="true">
                  {initials}
                  {profile.profilePhotoUrl && (
                    <img
                      src={profile.profilePhotoUrl}
                      alt=""
                      referrerPolicy="no-referrer"
                    />
                  )}
                </div>
                <div className="profile-identity">
                  <h2>{fullName}</h2>
                  <p>{profile.matricule}</p>
                  <span>{profile.programme}</span>
                </div>
                <div className="profile-brand-mark">
                  <BrandLogo />
                </div>
                <span
                  className={`status-badge ${
                    profile.isCurrentlyEnrolled ? "active" : "disabled"
                  }`}
                >
                  {profile.isCurrentlyEnrolled
                    ? "Currently Enrolled"
                    : "Not Currently Enrolled"}
                </span>
                {!isStudentView && (
                  <span
                    className={`status-badge ${profile.accountStatus.toLowerCase()}`}
                  >
                    Account {profile.accountStatus.toLowerCase()}
                  </span>
                )}
              </section>

              <section
                className="statistics-grid profile-statistics"
                aria-label="Academic progress"
              >
                <article className="stat-card">
                  <div className="stat-card-top">
                    <span>Cumulative GPA</span>
                    <span className="profile-stat-unit">/ 5.00</span>
                  </div>
                  <h2>{(cgpa?.gpa ?? 0).toFixed(2)}</h2>
                  <p>Weighted across published results</p>
                </article>
                <article className="stat-card">
                  <div className="stat-card-top">
                    <span>Latest Semester GPA</span>
                  </div>
                  <h2>{(latestGpa?.gpa ?? 0).toFixed(2)}</h2>
                  <p>
                    {latestGpa
                      ? `${latestGpa.semester} · ${latestGpa.academicYear}`
                      : "No published semester results"}
                  </p>
                </article>
                <article className="stat-card">
                  <div className="stat-card-top">
                    <span>Attempted Credits</span>
                  </div>
                  <h2>{cgpa?.totalCredits ?? 0}</h2>
                  <p>Credits with published results</p>
                </article>
                <article className="stat-card">
                  <div className="stat-card-top">
                    <span>Earned Credits</span>
                  </div>
                  <h2>{earnedCredits}</h2>
                  <p>Credits from passed courses</p>
                </article>
              </section>

              <div className="profile-content-grid">
                <section className="student-panel profile-section">
                  <div className="profile-section-heading">
                    <div>
                      <span>IDENTIFICATION</span>
                      <h2>Academic status</h2>
                    </div>
                  </div>
                  <dl className="profile-details">
                    <div>
                      <dt>Matriculation number</dt>
                      <dd>{profile.matricule}</dd>
                    </div>
                    <div>
                      <dt>Enrollment status</dt>
                      <dd>
                        {profile.isCurrentlyEnrolled
                          ? "Currently enrolled"
                          : "Not currently enrolled"}
                      </dd>
                    </div>
                    <div>
                      <dt>Current level</dt>
                      <dd>{profile.level.replaceAll("_", " ")}</dd>
                    </div>
                    <div>
                      <dt>Admission year</dt>
                      <dd>{profile.admissionYear}</dd>
                    </div>
                    <div>
                      <dt>Department</dt>
                      <dd>{profile.department}</dd>
                    </div>
                    <div>
                      <dt>Programme / Major</dt>
                      <dd>{profile.programme}</dd>
                    </div>
                  </dl>
                </section>

                <section className="student-panel profile-section">
                  <div className="profile-section-heading">
                    <div>
                      <span>PERSONAL DETAILS</span>
                      <h2>Contact information</h2>
                    </div>
                  </div>
                  <dl className="profile-details">
                    <div>
                      <dt>First name</dt>
                      <dd>{profile.firstName}</dd>
                    </div>
                    <div>
                      <dt>Last name</dt>
                      <dd>{profile.lastName}</dd>
                    </div>
                    <div>
                      <dt>Date of birth</dt>
                      <dd>{formatDate(profile.dateOfBirth)}</dd>
                    </div>
                    <div>
                      <dt>Gender</dt>
                      <dd>
                        {profile.gender.replaceAll("_", " ").toLowerCase()}
                      </dd>
                    </div>
                    <div>
                      <dt>Student email</dt>
                      <dd>{profile.email}</dd>
                    </div>
                    <div>
                      <dt>Phone number</dt>
                      <dd>{profile.phone}</dd>
                    </div>
                  </dl>
                </section>
              </div>

              <section className="student-panel profile-section profile-results-section">
                <div className="profile-section-heading">
                  <div>
                    <span>ACADEMIC RECORD</span>
                    <h2>Published courses & results</h2>
                  </div>
                  <Link className="view-button" to="/results">
                    Open results
                  </Link>
                </div>

                {publishedResults.length === 0 ? (
                  <div className="profile-empty-state">
                    <strong>No published course results yet</strong>
                    <p>
                      Once results are published, your grades and course credits
                      will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="table-wrapper">
                    <table className="student-table">
                      <thead>
                        <tr>
                          <th>Course</th>
                          <th>Semester</th>
                          <th>Credits</th>
                          <th>Total</th>
                          <th>Grade</th>
                        </tr>
                      </thead>
                      <tbody>
                        {publishedResults.map((result) => (
                          <tr key={result.id}>
                            <td>
                              <strong>{result.courseCode}</strong>
                              <span className="student-email">
                                {result.courseTitle}
                              </span>
                            </td>
                            <td>
                              {result.semester}
                              <span className="student-email">
                                {result.academicYear}
                              </span>
                            </td>
                            <td>{result.creditUnits}</td>
                            <td>{result.totalScore}%</td>
                            <td>
                              <span
                                className={`status-badge ${
                                  result.grade === "F" ? "suspended" : "active"
                                }`}
                              >
                                {result.grade}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              <section className="student-panel profile-section">
                <div className="profile-section-heading">
                  <div>
                    <span>TEACHING STAFF</span>
                    <h2>Lecturers on published courses</h2>
                  </div>
                </div>
                {lecturers.length === 0 ? (
                  <div className="profile-empty-state">
                    <strong>No lecturer assignment is on file</strong>
                    <p>
                      Lecturer details appear here when a lecturer is recorded
                      on one of your published course results.
                    </p>
                  </div>
                ) : (
                  <ul className="profile-lecturer-list">
                    {lecturers.map((lecturer) => (
                      <li key={lecturer.id}>{lecturer.email}</li>
                    ))}
                  </ul>
                )}
              </section>

              <p className="profile-note">
                Personal email, nationality, emergency contact, advisor, and
                tuition details are not currently stored in your student record.
                Contact the Registrar’s Office to update your information.
              </p>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
