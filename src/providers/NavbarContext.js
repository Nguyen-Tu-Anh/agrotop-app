'use client';

import { createContext, useContext, useState } from 'react';

const NavbarContext = createContext();

export const NavbarProvider = ({ children }) => {
  const [activeNavbar, setActiveNavbar] = useState(null);

  return (
    <NavbarContext.Provider value={{ activeNavbar, setActiveNavbar }}>
      {children}
    </NavbarContext.Provider>
  );
};

export const useNavbarContext = () => {
  const context = useContext(NavbarContext);
  if (!context) {
    throw new Error('useNavbarContext must be used within a NavbarProvider');
  }
  return context;
}; 