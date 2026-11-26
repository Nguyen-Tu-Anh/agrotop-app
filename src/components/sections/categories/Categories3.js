"use client";
import { scrollBehavior } from "@/libs/scrollBehavior";
import CategoryCard3 from "@/components/shared/cards/CategoryCard3";
import React, { useState, useEffect } from "react";
import { getActiveCategory, setActiveCategory } from "@/store/globalState";
import Products3 from "@/components/sections/products/Products3";
import { get } from "@/services/service";

const Categories3 = ({ type, categories, data }) => {
  const [activeCategory, setActiveCategoryState] = useState(
    getActiveCategory() || 1
  );
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);


  useEffect(() => {
    const handleCategoryChange = (e) => {
      const newCategory = parseInt(e.detail);
      if (newCategory !== activeCategory) {
        setActiveCategoryState(newCategory);
      }
    };

    window.addEventListener("categoryChanged", handleCategoryChange);
    return () => {
      window.removeEventListener("categoryChanged", handleCategoryChange);
    };
  }, [activeCategory]);

  // useEffect(() => {
  //   const fetchProducts = async () => {
  //     try {
  //       setLoading(true);
  //       const response = await get("/products/search", null, {
  //         params: {
  //           page: 0,
  //           size: 40,
  //           categoryId: activeCategory
  //         },
  //       });
  //       setProducts(response.products || []);
  //     } catch (error) {
  //       console.error("Error fetching products:", error);
  //       setProducts([]);
  //     } finally {
  //       setLoading(false);
  //     }
  //   };

  //   fetchProducts();
  // }, [activeCategory]);

  const handleCategoryChange = (categoryId) => {
    // if (categoryId !== activeCategory) {
      setActiveCategoryState(categoryId);
      setActiveCategory(categoryId);
      
      // Thêm logic scroll
      requestAnimationFrame(() => {
        const productsSection = document.getElementById('products-section');
        console.log("scroll category3");
        
        if (productsSection) {
          const offset = 100; // Điều chỉnh offset nếu cần
          const elementPosition = productsSection.getBoundingClientRect().top;
          const offsetPosition = elementPosition + window.pageYOffset;
          window.scrollTo({
            top: offsetPosition,
            behavior: scrollBehavior()
          });
        }
      });
    // }
  };

  return (
    <div>
      <div
        className={`ltn__category-area ${
          type === 3
            ? "pt-80 pb-85"
            : type === 2
            ? "section-bg-1 pt-115 pb-90"
            : "pt-115 pb-90"
        } `}
        // data-bs-bg="/img/bg/5.jpg"
      >
        <div className="container">
          <div className="row">
            <div className="col-lg-12">
              <div
                data-reveal=""
                className={`section-title-area ${
                  type === 2 || type === 3 ? "" : "ltn__section-title-2"
                } text-center`}
              >
                <h1
                style={{color: "#071c1f"}}
                  className={`text-[40px] section-title ${
                    type === 2 || type === 3 ? "" : "white-color"
                  }`}
                >
                  OUR GROUP
                </h1>
                {type ? (
                  <p data-reveal="">
                    A highly efficient slip-ring scanner for {"today's"}{" "}
                    diagnostic requirements.
                  </p>
                ) : (
                  ""
                )}
              </div>
            </div>
          </div>
          <div className="row g-4" style={{ 
            display: 'flex', 
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            margin: '0 -10px'
          }}>
            {categories?.map((category, idx) => (
              <div 
                key={idx} 
                data-reveal=""
                style={{
                  flex: '0 0 calc(20% - 20px)',
                  margin: '0 10px',
                  minWidth: '200px'
                }}
              >
                <CategoryCard3
                  category={category}
                  isActive={activeCategory === category.id}
                  onClick={() => handleCategoryChange(category.id)}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Categories3;
