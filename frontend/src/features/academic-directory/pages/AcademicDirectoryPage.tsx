import { useEffect, useState } from "react";

import Sidebar from "../../../components/layout/Sidebar";
import Topbar from "../../../components/layout/Topbar";
import api from "../../../services/api";

type DirectoryType = "courses" | "lecturers" | "departments";

interface DepartmentRecord {
  name: string;
  studentCount: number;
}

interface CourseRecord {
  courseId: string;
  courseCode: string;
  courseTitle: string;
  examinationCount: number;
  publishedResultCount: number;
}

interface LecturerRecord {
  id: string;
  email: string;
  status: string;
  lastLoginAt: string | null;
}

const directoryLabels: Record<
  DirectoryType,
  { title: string; description: string; sourceNote: string }
> = {
  courses: {
    title: "Courses",
    description:
      "Courses currently referenced by examination and result records.",
    sourceNote:
      "This directory is derived from examination and published-result records. Course ownership and lecturer assignments are not yet configured.",
  },
  lecturers: {
    title: "Lecturers",
    description: "Lecturer accounts registered in the SHIBUST portal.",
    sourceNote:
      "Lecturer profiles and course assignments are not yet configured; this directory currently shows account email and status.",
  },
  departments: {
    title: "Departments",
    description: "Departments represented in student academic records.",
    sourceNote:
      "This directory is derived from student records. Department management and department-to-course links are not yet configured.",
  },
};

export default function AcademicDirectoryPage({
  type,
}: {
  type: DirectoryType;
}) {
  const [departments, setDepartments] = useState<DepartmentRecord[]>([]);
  const [courses, setCourses] = useState<CourseRecord[]>([]);
  const [lecturers, setLecturers] = useState<LecturerRecord[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const request =
      type === "departments"
        ? api
            .get<{ departments: DepartmentRecord[] }>("/departments")
            .then((response) => {
              if (active) setDepartments(response.data.departments);
            })
        : type === "courses"
          ? api
              .get<{ courses: CourseRecord[] }>("/courses")
              .then((response) => {
                if (active) setCourses(response.data.courses);
              })
          : api
              .get<{ lecturers: LecturerRecord[] }>("/lecturers")
              .then((response) => {
                if (active) setLecturers(response.data.lecturers);
              });

    request
      .catch(() => {
        if (active) setError(`Unable to load ${type}`);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [type]);

  const normalizedSearch = search.trim().toLowerCase();
  const filteredDepartments = departments.filter((department) =>
    department.name.toLowerCase().includes(normalizedSearch),
  );
  const filteredCourses = courses.filter(
    (course) =>
      course.courseCode.toLowerCase().includes(normalizedSearch) ||
      course.courseTitle.toLowerCase().includes(normalizedSearch) ||
      course.courseId.toLowerCase().includes(normalizedSearch),
  );
  const filteredLecturers = lecturers.filter((lecturer) =>
    lecturer.email.toLowerCase().includes(normalizedSearch),
  );

  const count =
    type === "departments"
      ? filteredDepartments.length
      : type === "courses"
        ? filteredCourses.length
        : filteredLecturers.length;
  const directory = directoryLabels[type];

  return (
    <div className="dashboard-layout">
      <Sidebar />

      <main className="dashboard-main">
        <Topbar />

        <div className="dashboard-content">
          <section className="page-heading">
            <div>
              <h1>{directory.title}</h1>
              <p>{directory.description}</p>
            </div>
          </section>

          <section className="student-panel academic-directory-panel">
            <div className="academic-directory-toolbar">
              <input
                type="search"
                placeholder={`Search ${type}...`}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                aria-label={`Search ${type}`}
              />
              <span>{count} records</span>
            </div>

            {loading ? (
              <div className="empty-state">
                <strong>Loading {type}...</strong>
              </div>
            ) : error ? (
              <div className="login-error" role="alert">
                {error}
              </div>
            ) : count === 0 ? (
              <div className="empty-state">
                <strong>No {type} found</strong>
                <p>{directory.sourceNote}</p>
              </div>
            ) : type === "departments" ? (
              <div className="table-wrapper">
                <table className="student-table">
                  <thead>
                    <tr>
                      <th>Department</th>
                      <th>Students on Record</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredDepartments.map((department) => (
                      <tr key={department.name}>
                        <td>{department.name}</td>
                        <td>{department.studentCount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : type === "courses" ? (
              <div className="table-wrapper">
                <table className="student-table">
                  <thead>
                    <tr>
                      <th>Course Code</th>
                      <th>Course Title</th>
                      <th>Course ID</th>
                      <th>Examinations</th>
                      <th>Published Results</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredCourses.map((course) => (
                      <tr key={course.courseId}>
                        <td>
                          <strong>{course.courseCode}</strong>
                        </td>
                        <td>{course.courseTitle}</td>
                        <td>{course.courseId}</td>
                        <td>{course.examinationCount}</td>
                        <td>{course.publishedResultCount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="table-wrapper">
                <table className="student-table">
                  <thead>
                    <tr>
                      <th>Lecturer Account</th>
                      <th>Account Status</th>
                      <th>Last Login</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredLecturers.map((lecturer) => (
                      <tr key={lecturer.id}>
                        <td>{lecturer.email}</td>
                        <td>
                          <span
                            className={`status-badge ${lecturer.status.toLowerCase()}`}
                          >
                            {lecturer.status.toLowerCase()}
                          </span>
                        </td>
                        <td>
                          {lecturer.lastLoginAt
                            ? new Date(lecturer.lastLoginAt).toLocaleString()
                            : "Never"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <p className="directory-source-note">{directory.sourceNote}</p>
          </section>
        </div>
      </main>
    </div>
  );
}
