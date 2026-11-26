import { create } from 'zustand';

const useGlobalStore = create((set, get) => ({
  // State
  activeCategory: 0,
  activeIngredient: null,
  keySearch: '',
  isComingSoon: false,

  // Actions
  setActiveCategory: (categoryId) => {
    const safeCategoryId = categoryId ?? 0;
    set({ activeCategory: safeCategoryId });
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('categoryChanged', { detail: safeCategoryId.toString() }));
    }
  },

  setActiveIngredient: (ingredientId) => {
    const safeIngredientId = ingredientId ?? null;
    set({ activeIngredient: safeIngredientId });
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('ingredientChanged', { detail: safeIngredientId?.toString() || '' }));
    }
  },

  setKeySearch: (value) => {
    const safeValue = value || '';
    set({ keySearch: safeValue });
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('keySearchChanged', { detail: safeValue }));
    }
  },

  setIsComingSoon: (value) => {
    set({ isComingSoon: value });
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('comingSoonChanged', { detail: value.toString() }));
    }
  },

  // Reset search and coming soon state only
  resetSearch: () => {
    set({
      keySearch: '',
      isComingSoon: false,
    });
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('keySearchChanged', { detail: '' }));
      window.dispatchEvent(new CustomEvent('comingSoonChanged', { detail: 'false' }));
    }
  },

  // Reset all state to default values
  resetStore: () => {
    set({
      activeCategory: 0,
      activeIngredient: null,
      keySearch: '',
      isComingSoon: false,
    });
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('categoryChanged', { detail: '0' }));
      window.dispatchEvent(new CustomEvent('ingredientChanged', { detail: '' }));
      window.dispatchEvent(new CustomEvent('keySearchChanged', { detail: '' }));
      window.dispatchEvent(new CustomEvent('comingSoonChanged', { detail: 'false' }));
    }
  },

  // Getters
  getActiveCategory: () => get().activeCategory,
  getActiveIngredient: () => get().activeIngredient,
  getKeySearch: () => get().keySearch,
  getIsComingSoon: () => get().isComingSoon,
}));

// Legacy functions for backward compatibility
export const setActiveCategory = (categoryId) => useGlobalStore.getState().setActiveCategory(categoryId);
export const getActiveCategory = () => useGlobalStore.getState().getActiveCategory();
export const setActiveIngredient = (ingredientId) => useGlobalStore.getState().setActiveIngredient(ingredientId);
export const getActiveIngredient = () => useGlobalStore.getState().getActiveIngredient();
export const setKeySearch = (value) => useGlobalStore.getState().setKeySearch(value);
export const getKeySearch = () => useGlobalStore.getState().getKeySearch();

// New functions for isComingSoon
export const setIsComingSoon = (value) => useGlobalStore.getState().setIsComingSoon(value);
export const getIsComingSoon = () => useGlobalStore.getState().getIsComingSoon();

// Reset store function
export const resetStore = () => useGlobalStore.getState().resetStore();

// Reset search only function
export const resetSearch = () => useGlobalStore.getState().resetSearch();

export default useGlobalStore; 