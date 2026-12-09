import React from 'react';
import { Navigate } from 'react-router-dom';

export const CategoriesPage: React.FC = () => {
  return <Navigate to="/hymns" replace />;
};
