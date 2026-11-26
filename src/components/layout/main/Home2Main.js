"use client";
import { scrollBehavior } from "@/libs/scrollBehavior";
import About5 from "@/components/sections/about/About5";
import Blogs2 from "@/components/sections/blogs/Blogs2";
import CallToAction2 from "@/components/sections/call-to-action/CallToAction2";
import Categories3 from "@/components/sections/categories/Categories3";
import CounterUp2 from "@/components/sections/counters/CounterUp2";
import Features4 from "@/components/sections/features/Features4";
import Features5 from "@/components/sections/features/Features5";
import Hero2 from "@/components/sections/hero-banners/Hero2";
import FeaturedProducts from "@/components/sections/products/FeaturedProducts";
import Products3 from "@/components/sections/products/Products3";
import { get } from "@/services/service";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

const Home2Main = () => {
  const searchParams = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const categoriesRes = await get("/companies/list");

        const formattedCategories = categoriesRes.map((company) => ({
          id: company.id,
          title: company.name,
          image: company.images[0]?.path || "",
        }));

        // Sắp xếp lại mảng để id=1 nằm ở giữa
        const sortedCategories = [...formattedCategories].sort((a, b) => {
          if (a.id === 1) return 0;
          if (b.id === 1) return 0;
          return a.id - b.id;
        });

        // Tìm vị trí của phần tử có id=1
        const middleIndex = Math.floor(sortedCategories.length / 2);
        const idOneIndex = sortedCategories.findIndex((item) => item.id === 1);

        // Nếu tìm thấy phần tử có id=1, di chuyển nó vào giữa
        if (idOneIndex !== -1) {
          const [idOneItem] = sortedCategories.splice(idOneIndex, 1);
          sortedCategories.splice(middleIndex, 0, idOneItem);
        }

        setCategories(sortedCategories);
      } catch (error) {
        console.error("Error fetching data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [searchParams]);

  // Thêm useEffect để xóa categoryId khi refresh trang
  useEffect(() => {
    const handleBeforeUnload = () => {
      localStorage.removeItem("categoryId");
      window.scrollTo(0, 0);
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, []);

  // Thêm useEffect để scroll lên đầu trang khi chuyển page
  useEffect(() => {
    const productsSection = document.getElementById("products-section");
    if (productsSection) {
      const offset = 100;
      const elementPosition = productsSection.getBoundingClientRect().top;
      const currentScroll = window.pageYOffset;
      const offsetPosition = elementPosition + window.pageYOffset;

      // Kiểm tra vị trí scroll hiện tại
      if (currentScroll < 300) {
        window.scrollTo({
          top: offsetPosition - 200,
          behavior: scrollBehavior(),
        });
      } else {
        window.scrollTo({
          top: offsetPosition - 62,
          behavior: scrollBehavior(),
        });
      }
    }
  }, [currentPage]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // Thêm useEffect để lắng nghe sự thay đổi của categoryId
  useEffect(() => 
    {
    let scrollFrame;
    const handleStorageChange = () => {
      const categoryId = localStorage.getItem("categoryId");
      console.log("checkcategoryId", categoryId);

      if (categoryId) {
        console.log("co categoryId");

        cancelAnimationFrame(scrollFrame);
        scrollFrame = requestAnimationFrame(() => {
          const productsSection = document.getElementById("products-section");
          if (productsSection) {
            console.log("scroll main main");
            const offset = 100;
            const elementPosition = productsSection.getBoundingClientRect().top;
            console.log("elementPosition", elementPosition);
            const currentScroll = window.pageYOffset;
            const offsetPosition = elementPosition + window.pageYOffset;

            // Kiểm tra vị trí scroll hiện tại
            if (currentScroll < 300) {
              console.log("position",offsetPosition - 200);
              console.log("scroll k co header");
              window.scrollTo({
                top: offsetPosition - 200,
                behavior: scrollBehavior(),
              });
            } else {
              console.log("scroll co header");
              console.log("position",offsetPosition - 200);
              window.scrollTo({
                top: offsetPosition - 62,
                behavior: scrollBehavior(),
              });
            }
          } else {
            console.log("scroll k co products-section");
          }
        });
      }
    };
    // Lắng nghe sự kiện storage
    window.addEventListener("storage", handleStorageChange);

    // Kiểm tra ngay khi component mount
    handleStorageChange();

    return () => {
      cancelAnimationFrame(scrollFrame);
      window.removeEventListener("storage", handleStorageChange);
    };
  }, []);

  // if (loading) {
  //   return (
  //     <div className="flex items-center justify-center min-h-screen">
  //       <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
  //     </div>
  //   );
  // }

  return (
    <main>
      <Hero2 />
      {/* <Features5 />
      <About5 /> */}
      <Categories3 categories={categories} />
      <div id="products-section">
        <Products3 isDouble={false} />
      </div>
      {/* <CounterUp2 /> */}
      {/* <FeaturedProducts /> */}
      {/* <CallToAction2 /> */}
      <Blogs2 type={2} pb={"pb-70"} />
      {/* <Features4 type={2} mb={" mb-120"} /> */}
    </main>
  );
};

export default Home2Main;
