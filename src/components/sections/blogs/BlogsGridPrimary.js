"use client";
import { scrollBehavior } from "@/libs/scrollBehavior";
import BlogCardPrimary from "@/components/shared/cards/BlogCardPrimary";
import Nodata from "@/components/shared/no-data/Nodata";
import Pagination from "@/components/shared/paginations/Pagination";
import usePagination from "@/hooks/usePagination";
import { blogsData } from "@/data/blogs";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { setActiveCategory, setActiveIngredient, resetSearch } from "@/store/globalState";
import { useNavbarContext } from "@/providers/NavbarContext";
import { useCategoryContext } from "@/providers/CategoryContext";

const BlogsGridPrimary = () => {
  const blogs = blogsData;


  // get pagination details
  const {
    currentItems,
    currentpage,
    setCurrentpage,
    paginationItems,
    currentPaginationItems,
    showMore,
    totalPages,
    handleCurrentPage,
    firstItem,
    lastItem,
  } = usePagination(blogs, 6, 5);

  const router = useRouter();
  const { setActiveNavbar } = useNavbarContext();
  const { updateCategoryId } = useCategoryContext();

  const handleHomeClick = (e) => {
    e.preventDefault();
    resetSearch();
    setActiveNavbar && setActiveNavbar(null);
    setActiveCategory(null);
    setActiveIngredient(null);
    updateCategoryId && updateCategoryId(null);
    if (window.location.pathname === "/") {
      window.scrollTo({ top: 0, behavior: scrollBehavior() });
    } else {
      router.push("/");
    }
  };

  return (
    <div className="news-page ltn__blog-area ltn__blog-item-3-normal pt-[10px] md:pt-[20px] pb-10 bg-gradient-to-b from-[#fafbf7] to-[#fcfdf9]">
      <div className="container">
        <div className="ltn__breadcrumb-list mb-[20px]">
          <ul>
            <li>
              <Link onClick={handleHomeClick} href="/">Trang chủ</Link>
            </li>{" "}

            <li style={{ color: "#80b500" }}>Tin tức</li>
          </ul>
        </div>
        <div className="content-page-heading">
          <span className="content-page-eyebrow">AGROTOP</span>
          <h1>Tin tức</h1>
        </div>
        <div className="news-cards-grid">
          {/* <!-- Blog Item --> */}
          {blogsData?.map((blog, idx) => (
            <div key={blog.id || idx} className="news-card-column">
              <BlogCardPrimary blog={blog} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default BlogsGridPrimary;
