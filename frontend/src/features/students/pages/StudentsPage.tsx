import { useMemo, useState } from 'react';

import Sidebar from '../../../components/layout/Sidebar';
import Topbar from '../../../components/layout/Topbar';

import StudentTable from '../components/StudentTable';
import { students } from '../services/student.mock';

export default function StudentsPage() {
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('all');
  const [level, setLevel] = useState('all');

  const filteredStudents = useMemo(() => {
    return students.filter((student) => {
      const fullName = `${student.firstName} ${student.lastName}`;

      const matchesSearch =
        fullName.toLowerCase().includes(search.toLowerCase()) ||
        student.matricule.toLowerCase().includes(search.toLowerCase());

      const matchesDepartment =
        department === 'all' || student.department === department;

      const matchesLevel = level === 'all' || student.level === level;

      return matchesSearch && matchesDepartment && matchesLevel;
    });
  }, [search, department, level]);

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

            <button className="primary-button">
              + Register Student
            </button>
          </section>

          <section className="student-summary">
            <div>
              <span>Total Records</span>
              <strong>{students.length}</strong>
            </div>

            <div>
              <span>Active Students</span>
              <strong>
                {students.filter((student) => student.status === 'active').length}
              </strong>
            </div>

            <div>
              <span>Graduated</span>
              <strong>
                {students.filter((student) => student.status === 'graduated').length}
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
                <option value="Business Administration">Business Administration</option>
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
              Showing {filteredStudents.length} of {students.length} students
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}