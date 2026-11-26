"use client";
import { scrollBehavior } from "@/libs/scrollBehavior";
import { mediaUrl } from "@/libs/mediaUrl";
import getAllProducts from "@/libs/getAllProducts";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import SidebarTopRatedProducs from "@/components/shared/sidebars/widgets/SidebarTopRatedProducs";
import SidebarBanner from "@/components/shared/sidebars/widgets/SidebarBanner";
import { useProductContext } from "@/providers/ProductContext";
import ProductImageGallery from "@/components/shared/products/ProductImageGallery";
import ProductDetailsRight from "@/components/shared/products/ProductDetailsRight";
import { useCommonContext } from "@/providers/CommonContext";
import ProductDetailsTab from "@/components/shared/products/ProductDetailsTab";
import ProductDetailsTab2 from "@/components/shared/products/ProductDetailsTab2";
import { useState, useEffect } from "react";
import { get } from "@/services/service";
import { setActiveCategory, setActiveIngredient, resetSearch } from "@/store/globalState";
import { useNavbarContext } from "@/providers/NavbarContext";
import { useCategoryContext } from "@/providers/CategoryContext";

const ProductDetailsPrimary = ({ data, item, text, title }) => {
  const { name, path } = item ? item : {};
  const { isNotSidebar, type } = useCommonContext();
  const { setCurrentProduct } = useProductContext();
  const { code: currentCode } = useParams();
  const products = getAllProducts();
  const allImages = data?.images || [];
  const router = useRouter();
  const { setActiveNavbar } = useNavbarContext();
  const { updateCategoryId } = useCategoryContext();

  const formatImagePath = (path) => {
    return path?.replace(/\s/g, "%20");
  };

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

  if (!data) {
    return (
      <div className="container">
        <div className="row">
          <div className="col-12">
            <h2>Không tìm thấy sản phẩm</h2>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`pt-[10px] md:pt-[20px] ltn__shop-details-area bg-gradient-to-b from-[#fafbf7] to-[#fcfdf9] ${
        type === 1 || type === 2 ? "pb-85" : "pb-120"
      }`}
      onMouseEnter={() => setCurrentProduct(data)}
    >
      <div className="container">
        {/*  */}
        <div className="ltn__breadcrumb-list mb-[20px]">
          <ul>
            <li>
              <Link href="/" onClick={handleHomeClick}>Trang chủ</Link>
            </li>{" "}
            {item ? (
              <li>
                <Link href={path}>{name}</Link>
              </li>
            ) : (
              ""
            )}{" "}
            <li style={{ color: "#80b500" }}>{text}</li>
          </ul>
        </div>
        {/*  */}
        <div className="row">
          <div className={` ${isNotSidebar ? "" : "col-lg-8"} col-md-12`}>
            <div
              className={`ltn__shop-details-inner ${
                type === 1 || type === 2 ? "mb-10" : ""
              }`}
            >
              <div className="row">
                <div className={isNotSidebar ? "col-lg-6" : "col-md-6"}>
                  <ProductImageGallery key={data.code} product={data} />
                </div>
                <div className={isNotSidebar ? "col-lg-6" : "col-md-6"}>
                  {/*  */}
                  <ProductDetailsRight product={data} />
                </div>
              </div>
            </div>
            {/* <!-- Shop Tab Start --> */}
            {type === 1 || type === 2 ? (
              <ProductDetailsTab product={data} />
            ) : (
              ""
            )}
            {/* <!-- Shop Tab End --> */}
          </div>
          {isNotSidebar ? (
            ""
          ) : (
            <div className="col-lg-4">
              <aside className="sidebar ltn__shop-sidebar ltn__right-sidebar">
                {/* <!-- Top Rated Product Widget --> */}
                <SidebarTopRatedProducs categoryId={data?.companyId} productId={data?.id} />

                {/* <!-- Banner Widget --> */}
              </aside>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductDetailsPrimary;
