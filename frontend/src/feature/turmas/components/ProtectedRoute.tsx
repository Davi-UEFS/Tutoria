import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { UnauthorizedPage } from '../pages/UnauthorizedPage';
import {
  isTokenValid,
  clearAuthSession,
} from '../../../shared/utils/authUtils';

interface ProtectedRouteProps {
  allowedRoles: Array<'tutor' | 'aluno' | 'admin'>;
}

const normalizeUserRole = (user: any): 'tutor' | 'aluno' | 'admin' => {
  const rawRole = [
    user?.tipo,
    user?.papel,
    user?.role,
    user?.perfil,
    user?.cargo,
  ]
    .filter(Boolean)
    .map((value) => String(value).trim().toLowerCase())
    .find(Boolean);

  if (!rawRole) return 'aluno';

  if (['admin', 'administrador', 'adm'].includes(rawRole)) return 'admin';
  if (['tutor', 'professor', 'docente', 'mentor'].includes(rawRole)) return 'tutor';

  return 'aluno';
};

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  allowedRoles,
}) => {
  const token = localStorage.getItem('@token');
  const rawUser = localStorage.getItem('@user');

  // Verifica a existência e a validade do token.
  if (!isTokenValid(token) || !rawUser) {
    clearAuthSession();
    return <Navigate to="/login" replace />;
  }

  let user: any;

  try {
    user = JSON.parse(rawUser);
  } catch {
    clearAuthSession();
    return <Navigate to="/login" replace />;
  }

  const userRole = normalizeUserRole(user);

  if (!allowedRoles.includes(userRole)) {
    return <UnauthorizedPage />;
  }

  return <Outlet />;
};