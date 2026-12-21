
import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';

import Sidebar from '../../../components/layout/Sidebar';
import Topbar from '../../../components/layout/Topbar';

import StudentTable from '../components/StudentTable';
import StudentRegistrationForm from '../components/StudentRegistrationForm';
import type { Student } from '../types/student.types';
import api from '../../../services/api';
import { useAuth } from '../../auth/AuthContext';

interface StudentRegistrationData {
  matricule: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  gender: 'male' | 'female';
  department: string;
  programme: string;
  level: 'Level 100' | 'Level 200' | 'Level 300' | 'Level 400';
  admissionYear: number;
}

interface RegistrationResponse {
  message: string;
  student: Student;
  invitationSent: boolean;
  invitationMessage: string;
  activationUrl?: string;
}

export default function StudentsPage() {
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('all');
  const [level, setLevel] = useState('all');
  const [showRegistration, setShowRegistration] = useState(false);
  const [studentList, setStudentList] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState('');
  const [formError, setFormError] = useState('');
  const [invitation, setInvitation] =
    useState<RegistrationResponse | null>(null);
  const [resending, setResending] = useState(false);
  const canManage = ['SUPER_ADMIN', 'ADMIN', 'REGISTRAR'].includes(
    user?.role ?? '',
  );
  const canDelete = user?.role === 'SUPER_ADMIN';

  const handleDeleteStudent = async (student: Student) => {
    if (
      !window.confirm(
        `Permanently delete ${student.firstName} ${student.lastName} (${student.matricule})? This removes their account and academic records.`,
      )
    ) {
      return;
    }
    try {
      await api.delete(`/super-admin/students/${student.id}`);
      setStudentList((previous) =>
        previous.filter((item) => item.id !== student.id),
      );
    } catch {
      setPageError('Unable to delete this student');
    }
  };

  const loadStudents = () => {
    api
      .get<{ students: Student[] }>('/students')
      .then((response) => setStudentList(response.data.students))
      .catch(() => setPageError('Unable to load student records'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (canManage) loadStudents();
  }, [canManage]);

  const handleStudentRegistration = async (
    data: StudentRegistrationData,
  ) => {
    setFormError('');
    setInvitation(null);
    try {
      const response = await api.post<RegistrationResponse>(
        '/admin/students',
        {
          ...data,
          gender: data.gender.toUpperCase(),
          level: data.level.toUpperCase().replace(' ', '_'),
        },
      );
      setInvitation(response.data);
      setShowRegistration(false);
      setStudentList((previousStudents) => [
        response.data.student,
        ...previousStudents.filter(
          (student) => student.id !== response.data.student.id,
        ),
      ]);
    } catch (error: unknown) {
      const responseError = error as {
        response?: { data?: { message?: string | string[] } };
      };
      const message = responseError.response?.data?.message;
      setFormError(
        Array.isArray(message)
          ? message.join(', ')
          : message ?? 'Unable to register student',
      );
    }
  };

  const resendInvitation = async () => {
    if (!invitation) return;
    setResending(true);
    setFormError('');
    try {
      const response = await api.post<RegistrationResponse>(
        `/admin/students/${invitation.student.id}/activation`,
      );
      setInvitation(response.data);
    } catch {
      setFormError('Unable to resend the activation invitation');
    } finally {
      setResending(false);
    }
  };

  const copyActivationLink = async () => {
    if (!invitation?.activationUrl) return;
    try {
      await navigator.clipboard.writeText(invitation.activationUrl);
    } catch {
      setFormError('Could not copy the link. Select and copy it manually.');
    }
  };

  const filteredStudents = useMemo(() => {
    return studentList.filter((student) => {
      const fullName = `${student.firstName} ${student.lastName}`;

      const matchesSearch =
        fullName.toLowerCase().includes(search.toLowerCase()) ||
        student.matricule.toLowerCase().includes(search.toLowerCase());

      const matchesDepartment =
        department === 'all' || student.department === department;

      const matchesLevel =
        level === 'all' ||
        student.level === level ||
        student.level === level.toUpperCase().replace(' ', '_');

      return matchesSearch && matchesDepartment && matchesLevel;
    });
  }, [studentList, search, department, level]);

  if (!canManage) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="dashboard-layout">
      <Sidebar />

      <main className="dashboard-main">
        <Topbar />

        <div className="dashboard-content">
          <section className="page-heading">
            <div>
              <h1>Student Management</h1>
              <p>Manage student records and academic information.</p>
            </div>

            <button id="#addstudent"
              className="primary-button"
              onClick={() => setShowRegistration(true)}
            >
              + Register Student
            </button>
          </section>

          {invitation && (
            <section className="student-panel invitation-panel" role="status">
              <div>
                <h3>
                  {invitation.invitationSent
                    ? 'Student registered and invited'
                    : 'Student registered'}
                </h3>
                <p>{invitation.invitationMessage}</p>
                <strong>
                  {invitation.student.firstName} {invitation.student.lastName}
                  {' · '}
                  {invitation.student.matricule}
                </strong>
              </div>
              {invitation.activationUrl ? (
                <div className="invitation-link">
                  <input
                    aria-label="Student activation link"
                    readOnly
                    value={invitation.activationUrl}
                  />
                  <button
                    type="button"
                    className="cancel-button"
                    onClick={copyActivationLink}
                  >
                    Copy link
                  </button>
                  <Link to={invitation.activationUrl} target="_blank">
                    Open activation page
                  </Link>
                </div>
              ) : !invitation.invitationSent ? (
                <button
                  type="button"
                  className="primary-button"
                  onClick={resendInvitation}
                  disabled={resending}
                >
                  {resending ? 'Sending...' : 'Resend activation'}
                </button>
              ) : null}
            </section>
          )}

          {formError && (
            <div className="login-error" role="alert">
              {formError}
            </div>
          )}

          <section className="student-summary">
            <div>
              <span>Total Records</span>
              <strong>{studentList.length}</strong>
            </div>

            <div>
              <span>Active Students</span>
              <strong>
                {studentList.filter((student) => student.status === 'active').length}
              </strong>
            </div>

            <div>
              <span>Graduated</span>
              <strong>
                {studentList.filter((student) => student.status === 'graduated').length}
              </strong>
            </div>
          </section>

          <section className="student-panel">
            <div className="student-toolbar">
              <input
                type="search"
                placeholder="Search by name or matriculation number..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />

              <select
                value={department}
                onChange={(event) => setDepartment(event.target.value)}
              >
                <option value="all">All Departments</option>
                <option value="Software Engineering">Software Engineering</option>
                <option value="Computer Science">Computer Science</option>
                <option value="Business Administration">
                  Business Administration
                </option>
              </select>

              <select
                value={level}
                onChange={(event) => setLevel(event.target.value)}
              >
                <option value="all">All Levels</option>
                <option value="Level 100">Level 100</option>
                <option value="Level 200">Level 200</option>
                <option value="Level 300">Level 300</option>
                <option value="Level 400">Level 400</option>
              </select>
            </div>

            {loading ? (
              <div className="empty-state">
                <strong>Loading student records...</strong>
              </div>
            ) : pageError ? (
              <div className="login-error" role="alert">{pageError}</div>
            ) : (
              <StudentTable
                students={filteredStudents}
                onDelete={canDelete ? handleDeleteStudent : undefined}
              />
            )}

            <div className="table-footer">
              Showing {filteredStudents.length} of {studentList.length} students
            </div>
          </section>

          {showRegistration && (
            <section className="student-panel registration-panel">
              <div className="panel-heading">
                <h3>Register New Student</h3>
                <span>Enter the student's information below.</span>
              </div>

              <StudentRegistrationForm
                onCancel={() => setShowRegistration(false)}
                onSubmit={handleStudentRegistration}
              />
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
