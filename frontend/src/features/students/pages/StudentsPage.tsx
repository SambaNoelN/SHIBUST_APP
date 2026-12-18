
import { useMemo, useState } from 'react';

import Sidebar from '../../../components/layout/Sidebar';
import Topbar from '../../../components/layout/Topbar';

import StudentTable from '../components/StudentTable';
import StudentRegistrationForm from '../components/StudentRegistrationForm';

import { students } from '../services/student.mock';
import type { Student } from '../types/student.types';

interface StudentRegistrationData {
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

export default function StudentsPage() {
  // State declarations must be inside the component.
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('all');
  const [level, setLevel] = useState('all');
  const [showRegistration, setShowRegistration] = useState(false);
  const [studentList, setStudentList] = useState<Student[]>(students);

  const handleStudentRegistration = (data: StudentRegistrationData) => {
  const newStudent: Student = {
    id: crypto.randomUUID(),
    matricule: `TEMP-${Date.now()}`,
    firstName: data.firstName,
    lastName: data.lastName,
    email: data.email,
    phone: data.phone,
    dateOfBirth: data.dateOfBirth,
    gender: data.gender,
    department: data.department,
    programme: data.programme,
    level: data.level,
    status: 'active',
    admissionYear: data.admissionYear,
  };

  setStudentList((previousStudents) => [
    newStudent,
    ...previousStudents,
  ]);

  setShowRegistration(false);

  alert('Student added successfully!');
};

  const filteredStudents = useMemo(() => {
    return studentList.filter((student) => {
      const fullName = `${student.firstName} ${student.lastName}`;

      const matchesSearch =
        fullName.toLowerCase().includes(search.toLowerCase()) ||
        student.matricule.toLowerCase().includes(search.toLowerCase());

      const matchesDepartment =
        department === 'all' || student.department === department;

      const matchesLevel = level === 'all' || student.level === level;

      return matchesSearch && matchesDepartment && matchesLevel;
    });
  }, [studentList, search, department, level]);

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

            <StudentTable students={filteredStudents} />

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
