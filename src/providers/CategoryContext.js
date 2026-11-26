'use client';
import { createContext, useContext, useState } from 'react';

const CategoryContext = createContext();

export const CategoryProvider = ({ children }) => {
  const [categoryId, setCategoryId] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('categoryId') ? parseInt(localStorage.getItem('categoryId')) : null;
    }
    return null;
  });

  const updateCategoryId = (newCategoryId) => {
    setCategoryId(newCategoryId);
    if (typeof window !== 'undefined') {
      localStorage.setItem('categoryId', newCategoryId ? newCategoryId.toString() : '');
    }
  };

  return (
    <CategoryContext.Provider value={{ categoryId, updateCategoryId }}>
      {children}
    </CategoryContext.Provider>
  );
};

export const useCategoryContext = () => {
  const context = useContext(CategoryContext);
  if (!context) {
    throw new Error('useCategoryContext must be used within a CategoryProvider');
  }
  return context;
}; 