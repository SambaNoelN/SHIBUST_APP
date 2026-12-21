import { useEffect, useState } from 'react';
import { Navigate, Link } from 'react-router-dom';

import Sidebar from '../../../components/layout/Sidebar';
import Topbar from '../../../components/layout/Topbar';
import api from '../../../services/api';
import { useAuth } from '../../auth/AuthContext';

interface StudentProfile {
  id: string;
  matricule: string;
  firstName: string;
  lastName: string;
  middleName: string | null;
  email: string;
  gender: string;
  dateOfBirth: string;
  phone: string;
  department: string;
  programme: string;
  level: string;
  admissionYear: number;
  isCurrentlyEnrolled: boolean;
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

export default function StudentProfilePage() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [cgpa, setCgpa] = useState<AcademicSummary | null>(null);
  const [latestGpa, setLatestGpa] = useState<SemesterGpa | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      api.get<{ student: StudentProfile }>('/students/me'),
      api.get<AcademicSummary>('/academic-records/me/cgpa'),
      api.get<{ semesters: SemesterGpa[] }>('/academic-records/me/gpa'),
    ])
      .then(([profileResponse, cgpaResponse, gpaResponse]) => {
        setProfile(profileResponse.data.student);
        setCgpa(cgpaResponse.data);
        setLatestGpa(gpaResponse.data.semesters[0] ?? null);
      })
      .catch(() => setError('Unable to load your student profile'))
      .finally(() => setLoading(false));
  }, []);

  if (user?.role !== 'STUDENT') {
    return <Navigate to="/" replace />;
  }

  const fullName = profile
    ? [profile.firstName, profile.middleName, profile.lastName]
        .filter(Boolean)
        .join(' ')
    : '';
  const initials = profile
    ? `${profile.firstName[0] ?? ''}${profile.lastName[0] ?? ''}`
    : '';

  return (
    <div className="dashboard-layout">
      <Sidebar />

      <main className="dashboard-main">
        <Topbar />

        <div className="dashboard-content">
          <section className="page-heading">
            <div>
              <h1>My Student Profile</h1>
              <p>Your personal and academic information.</p>
            </div>
            <Link className="primary-button profile-results-link" to="/results">
              View Results
            </Link>
          </section>

          {loading ? (
            <section className="student-panel empty-state">
              <strong>Loading your profile...</strong>
            </section>
          ) : error || !profile ? (
            <div className="login-error" role="alert">
              {error || 'Student profile not found'}
            </div>
          ) : (
            <>
              <section className="profile-hero">
                <div className="profile-avatar" aria-hidden="true">
                  {initials}
                </div>
                <div className="profile-identity">
                  <h2>{fullName}</h2>
                  <p>{profile.matricule}</p>
                </div>
                <span
                  className={`status-badge ${
                    profile.isCurrentlyEnrolled ? 'active' : 'suspended'
                  }`}
                >
                  {profile.isCurrentlyEnrolled
                    ? 'Currently Enrolled'
                    : 'Not Currently Enrolled'}
                </span>
              </section>

              <section className="student-summary results-summary">
                <div>
                  <span>Cumulative GPA</span>
                  <strong>{(cgpa?.gpa ?? 0).toFixed(2)}</strong>
                </div>
                <div>
                  <span>Latest Term GPA</span>
                  <strong>{(latestGpa?.gpa ?? 0).toFixed(2)}</strong>
                  {latestGpa && (
                    <small>
                      {latestGpa.academicYear} · {latestGpa.semester}
                    </small>
                  )}
                </div>
                <div>
                  <span>Completed Credits</span>
                  <strong>{cgpa?.totalCredits ?? 0}</strong>
                </div>
              </section>

              <section className="profile-details-grid">
                <article className="student-panel">
                  <h2>Personal Information</h2>
                  <dl className="profile-details">
                    <div>
                      <dt>Full name</dt>
                      <dd>{fullName}</dd>
                    </div>
                    <div>
                      <dt>Email address</dt>
                      <dd>{profile.email}</dd>
                    </div>
                    <div>
                      <dt>Phone number</dt>
                      <dd>{profile.phone}</dd>
                    </div>
                    <div>
                      <dt>Date of birth</dt>
                      <dd>
                        {new Date(profile.dateOfBirth).toLocaleDateString()}
                      </dd>
                    </div>
                    <div>
                      <dt>Gender</dt>
                      <dd>{profile.gender.replaceAll('_', ' ')}</dd>
                    </div>
                  </dl>
                </article>

                <article className="student-panel">
                  <h2>Academic Information</h2>
                  <dl className="profile-details">
                    <div>
                      <dt>Matriculation number</dt>
                      <dd>{profile.matricule}</dd>
                    </div>
                    <div>
                      <dt>Department</dt>
                      <dd>{profile.department}</dd>
                    </div>
                    <div>
                      <dt>Programme</dt>
                      <dd>{profile.programme}</dd>
                    </div>
                    <div>
                      <dt>Current level</dt>
                      <dd>{profile.level.replaceAll('_', ' ')}</dd>
                    </div>
                    <div>
                      <dt>Admission year</dt>
                      <dd>{profile.admissionYear}</dd>
                    </div>
                  </dl>
                </article>
              </section>

              <p className="profile-note">
                If any personal or academic information needs correction,
                contact the Registrar’s Office.
              </p>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
