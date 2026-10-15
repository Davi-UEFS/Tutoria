// src/shared/components/ProtectedRoute.tsx
import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { UnauthorizedPage } from '../pages/UnauthorizedPage';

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

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ allowedRoles }) => {
  const token = localStorage.getItem('@token');
  const rawUser = localStorage.getItem('@user');

  // 1. Se não tiver token, redireciona para o login
  if (!token || !rawUser) {
    return <Navigate to="/login" replace />;
  }

  const user = JSON.parse(rawUser);

  // Normaliza o papel vindo do backend
  const userRole: 'tutor' | 'aluno' =
    user.tipo === 'TUTOR' || user.papel === 'tutor' || user.tipo === 'PROFESSOR'
      ? 'tutor'
      : 'aluno';

  // 2. Se o papel do usuário não estiver na lista de papéis permitidos, bloqueia
  if (!allowedRoles.includes(userRole)) {
    return <UnauthorizedPage />;
  }

  // 3. Se estiver tudo OK, renderiza as rotas filhas
  return <Outlet />;
};