import { Link } from 'react-router-dom';
import type { Student } from '../types/student.types';

interface StudentTableProps {
  students: Student[];
  onDelete?: (student: Student) => void;
}

export default function StudentTable({ students, onDelete }: StudentTableProps) {
  if (students.length === 0) {
    return (
      <div className="empty-state">
        <h3>No students found</h3>
        <p>Try changing your search or filters.</p>
      </div>
    );
  }

  return (
    <div className="table-wrapper">
      <table className="student-table">
        <thead>
          <tr>
            <th>Matriculation No.</th>
            <th>Student Name</th>
            <th>Department</th>
            <th>Level</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>

        <tbody>
          {students.map((student) => (
            <tr key={student.id}>
              <td>{student.matricule}</td>
              <td>
                <strong>
                  {student.firstName} {student.lastName}
                </strong>
                <span className="student-email">{student.email}</span>
              </td>
              <td>{student.department}</td>
              <td>{student.level}</td>
              <td>
                <span className={`status-badge ${student.status}`}>
                  {student.status}
                </span>
              </td>
              <td>
                <Link
                  className="view-button"
                  to={`/students/${student.id}`}
                  aria-label={`View profile for ${student.firstName} ${student.lastName}`}
                >
                  View
                </Link>
                {onDelete && (
                  <button
                    className="user-action-button danger"
                    type="button"
                    style={{ marginLeft: 8 }}
                    onClick={() => onDelete(student)}
                  >
                    Delete
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}