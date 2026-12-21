import { createBrowserRouter } from "react-router-dom";

import LoginPage from "../features/auth/pages/LoginPage";
import DashboardPage from "../features/dashboard/pages/DashboardPage";
import StudentsPage from "../features/students/pages/StudentsPage";
import ProtectedRoute from "../features/auth/ProtectedRoute";
import ResultsPage from "../features/results/pages/ResultsPage";
import ExaminationsPage from "../features/examinations/pages/ExaminationsPage";
import SuperAdminPage from "../features/super-admin/pages/SuperAdminPage";
import StudentProfilePage from "../features/students/pages/StudentProfilePage";
import ActivateAccountPage from "../features/auth/pages/ActivateAccountPage";
import AcademicDirectoryPage from "../features/academic-directory/pages/AcademicDirectoryPage";

export const router = createBrowserRouter([
  {
    path: "/login",
    element: <LoginPage />,
  },
  {
    path: "/login/:loginType",
    element: <LoginPage />,
  },
  {
    path: "/activate",
    element: <ActivateAccountPage />,
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        path: "/",
        element: <DashboardPage />,
      },
      {
        path: "/students",
        element: <StudentsPage />,
      },
      {
        path: "/students/:studentId",
        element: <StudentProfilePage />,
      },
      {
        path: "/profile",
        element: <StudentProfilePage />,
      },
      {
        path: "/results",
        element: <ResultsPage />,
      },
      {
        path: "/examinations",
        element: <ExaminationsPage />,
      },
      {
        path: "/super-admin",
        element: <SuperAdminPage />,
      },
      {
        path: "/courses",
        element: <AcademicDirectoryPage type="courses" />,
      },
      {
        path: "/lecturers",
        element: <AcademicDirectoryPage type="lecturers" />,
      },
      {
        path: "/departments",
        element: <AcademicDirectoryPage type="departments" />,
      },
    ],
  },
]);
