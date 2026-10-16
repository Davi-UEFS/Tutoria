// src/shared/components/ProtectedRoute.tsx
import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { UnauthorizedPage } from '../pages/UnauthorizedPage';

interface ProtectedRouteProps {
  allowedRoles: Array<'tutor' | 'aluno' | 'admin'>;
}


export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ allowedRoles }) => {
  const token = localStorage.getItem('@token');
  const rawUser = localStorage.getItem('@user');

  // 1. Se não tiver token, redireciona para o login
  if (!token || !rawUser) {
    return <Navigate to="/login" replace />;
  }

  const user = JSON.parse(rawUser);

  // Normaliza o papel vindo do backend
  let userRole: 'tutor' | 'aluno' | 'admin';

  if (user.tipo === 'ADMIN') {
    userRole = 'admin';
  } else if (
      user.tipo === 'TUTOR' ||
      user.papel === 'tutor' ||
      user.tipo === 'PROFESSOR'
  ) {
    userRole = 'tutor';
  } else {
    userRole = 'aluno';
  }

  // 2. Se o papel do usuário não estiver na lista de papéis permitidos, bloqueia
  if (!allowedRoles.includes(userRole)) {
    return <UnauthorizedPage />;
  }

  // 3. Se estiver tudo OK, renderiza as rotas filhas
  return <Outlet />;
};