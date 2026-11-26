// Category state management
let categoryId = typeof window !== 'undefined' ? 
  (localStorage.getItem('categoryId') ? parseInt(localStorage.getItem('categoryId')) : null) : 
  null;

const useCategoryStore = () => {
  const setCategoryId = (newCategoryId) => {
    categoryId = newCategoryId;
    if (typeof window !== 'undefined') {
      localStorage.setItem('categoryId', newCategoryId ? newCategoryId.toString() : '');
    }
    // Dispatch event để thông báo thay đổi
    window.dispatchEvent(new CustomEvent('categoryChanged', { detail: newCategoryId?.toString() }));
  };

  return {
    categoryId,
    setCategoryId
  };
};

export default useCategoryStore; 