import { get } from "@/services/service";
import TopRatedProductCard from "../../cards/TopRatedProductCard";
import { useEffect, useState } from "react";
import Link from "next/link";
import { getActiveCategory, setActiveCategory } from "@/store/globalState";

const SidebarTopRatedProducs = ({ categoryId, productId }) => {
  const [products, setProducts] = useState([]);
  const activeCategory = getActiveCategory();
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await get("/products/search", null, {
          params: {
            page: 0,
            size: 40,
            companyId: categoryId,
            productId: productId
          },
        });

        if (response?.products) {
          // Lọc ra 3 sản phẩm cùng categoryId
          const filteredProducts = response.products
            .filter((product) => product.id !== productId)
            .slice(0, 3);
          setProducts(filteredProducts);
          
        }
      } catch (error) {
        console.error("Error fetching related products:", error);
      }
    };

    if (categoryId) {
      fetchProducts();
    }
  }, [categoryId, productId]);

  return (
    <div className="widget ltn__top-rated-product-widget related-products-panel">
      <h4 className="ltn__widget-title ltn__widget-title-border">
        Sản phẩm liên quan
      </h4>
      <ul>
        {products?.map((product, idx) => (
          <li key={product.id}>
            <TopRatedProductCard product={product} />
          </li>
        ))}
      </ul>
      <div className="flex justify-center mt-[25px]">
        <Link
          onClick={() => {
            if (typeof window !== "undefined") {
              localStorage.setItem("categoryId", 5);
              setActiveCategory(categoryId);
              window.dispatchEvent(new Event("storage"));
            }
          }}
          className="related-products-more"
          href={`/`}
        >
          <span>
            Xem thêm
          </span>
        </Link>
      </div>
    </div>
  );
};

export default SidebarTopRatedProducs;
