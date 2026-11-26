"use client";
import React, { useEffect, useState } from "react";
import { get } from "@/services/service";
import { useRouter, useSearchParams } from "next/navigation";

const ProductCategories = ({ onCatalogChange, onSelection }) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [ingredientsByCategory, setIngredientsByCategory] = useState({});

  // Lấy category và ingredient từ URL
  const currentCategory = parseInt(searchParams.get('category') || '0');
  const currentIngredient = parseInt(searchParams.get('ingredient') || '0');

  // Share the sidebar's existing data with the results toolbar without fetching it twice.
  useEffect(() => {
    onCatalogChange?.({ categories, ingredientsByCategory });
  }, [categories, ingredientsByCategory, onCatalogChange]);

  useEffect(() => {
    const fetchCategories = async () => {
      const data = await get("/categories/list");
      setCategories(data.categories || []);
      // Gọi tiếp ingredients cho từng category
      data.categories.forEach(async (cat) => {
        const ings = await get(`/ingredients/category/${cat.id}`);
        setIngredientsByCategory((prev) => ({
          ...prev,
          [cat.id]: ings,
        }));
      });
    };
    fetchCategories();
  }, []);

  const updateURL = (newParams) => {
    const params = new URLSearchParams(searchParams.toString());
    
    // Clear search khi thay đổi category/ingredient
    params.delete('search');
    
    // Cập nhật các params mới
    Object.entries(newParams).forEach(([key, value]) => {
      if (value !== null && value !== undefined && value !== '') {
        params.set(key, value.toString());
      } else {
        params.delete(key);
      }
    });
    
    // Reset về trang 1 khi thay đổi filter
    params.set('page', '1');
    
    // Update the results without moving the viewport away from the chosen filter.
    router.push(`?${params.toString()}`, { scroll: false });
    onSelection?.();
  };

  const handleIngredientClick = (ingredient) => {
    // Tìm category cha của ingredient
    const parentCategory = categories.find(cat => 
      ingredientsByCategory[cat.id]?.some(ing => ing.id === ingredient.id)
    );
    
    const newParams = {
      ingredient: ingredient.id,
      comingSoon: ingredient.comingSoon || false,
      category: parentCategory ? parentCategory.id : null
    };
    
    updateURL(newParams);
  };

  const handleCategoryClick = (categoryId) => {
    const newParams = {
      category: categoryId,
      ingredient: null,
      comingSoon: false
    };
    
    updateURL(newParams);
  };

  return (
    <div>
      {categories.map((cat) => (
        <div key={cat.id} className="widget ltn__menu-widget catalog-filter-group">
          <h4 
            className={`ltn__widget-title ltn__widget-title-border hover:text-[#80B500] transition-all duration-300 cursor-pointer ${currentCategory === cat.id ? 'text-[#80B500] active' : ''}`}
          >
            <button type="button" className="catalog-category-choice" aria-pressed={currentCategory === cat.id && !currentIngredient} onClick={() => handleCategoryClick(cat.id)}>
              {cat.name}
            </button>
          </h4>
          <ul>
            {(ingredientsByCategory[cat.id] || [])
              .slice() // tạo bản sao để không mutate state
              .sort((a, b) => {
                // Đẩy những cái có comingSoon xuống dưới cùng
                if ((a.comingSoon && b.comingSoon) || (!a.comingSoon && !b.comingSoon)) return 0;
                if (a.comingSoon) return 1;
                if (b.comingSoon) return -1;
                return 0;
              })
              .map((ing) => (
                <li 
                  className={`flex justify-between font-semibold text-[14px] cursor-pointer hover:text-[#80B500] transition-all duration-300 ${currentIngredient === ing.id ? 'text-[#80B500]' : ''}`}
                  key={ing.id}
                >
                  <button type="button" className="catalog-ingredient-choice" aria-pressed={currentIngredient === ing.id} onClick={() => handleIngredientClick(ing)}>
                    <span className="flex-1">
                      {ing.name}
                    </span>
                    <span aria-hidden="true">
                      <i className="fas fa-long-arrow-alt-right"></i>
                    </span>
                  </button>
                </li>
              ))}
          </ul>
        </div>
      ))}
    </div>
  );
};

export default ProductCategories;
