import React from 'react';
import { useAuth } from '@/contexts/AuthContext';

interface ProtectedRouteProps {
  children: React.ReactNode;
  adminOnly?: boolean;
  fallback?: React.ReactNode;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ 
  children, 
  adminOnly = false,
  fallback 
}) => {
  const { isAuthenticated, isAdmin } = useAuth();

  if (!isAuthenticated) {
    return fallback || <div>Please sign in to access this page.</div>;
  }

  if (adminOnly && !isAdmin) {
    return fallback || <div>Admin access required.</div>;
  }

  return <>{children}</>;
};

export default ProtectedRoute;