import { createBrowserRouter } from 'react-router-dom';

import LoginPage from '../features/auth/pages/LoginPage';
import DashboardPage from '../features/dashboard/pages/DashboardPage';
import StudentsPage from '../features/students/pages/StudentsPage';
import ProtectedRoute from '../features/auth/ProtectedRoute';
import ResultsPage from '../features/results/pages/ResultsPage';
import ExaminationsPage from '../features/examinations/pages/ExaminationsPage';
import SuperAdminPage from '../features/super-admin/pages/SuperAdminPage';
import StudentProfilePage from '../features/students/pages/StudentProfilePage';

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        path: '/',
        element: <DashboardPage />,
      },
      {
        path: '/students',
        element: <StudentsPage />,
      },
      {
        path: '/profile',
        element: <StudentProfilePage />,
      },
      {
        path: '/results',
        element: <ResultsPage />,
      },
      {
        path: '/examinations',
        element: <ExaminationsPage />,
      },
      {
        path: '/super-admin',
        element: <SuperAdminPage />,
      },
    ],
  },
]);