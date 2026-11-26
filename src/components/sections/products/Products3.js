"use client";
import { scrollBehavior } from "@/libs/scrollBehavior";
import ProductCardPrimary from "@/components/shared/cards/ProductCardPrimary";
import getAllProducts from "@/libs/getAllProducts";
import makePath from "@/libs/makePath";
import Link from "next/link";
import { useState, useEffect } from "react";
import { get } from "@/services/service";
import ProductSidebar from "@/components/shared/sidebars/ProductSidebar";
import ShopDataShowing from "@/components/shared/products/ShopDataShowing";
import ShopShortSelect from "@/components/shared/products/ShopShortSelect";
import { getActiveCategory } from "@/store/globalState";
import { useSearchParams } from "next/navigation";
import { useNavbarContext } from "@/providers/NavbarContext";
import Pagination from "@/components/shared/Pagination";

const Products3 = ({
  title,
  desc,
  isSmallTitle,
  subtitle,
  pt,
  type,
  isDouble,
}) => {
  const { setActiveNavbar } = useNavbarContext();
  const [data, setData] = useState(null);
  const [pesticideData, setPesticideData] = useState(null);
  const [fungicideData, setFungicideData] = useState(null);
  const [otherData, setOtherData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [pesticideLoading, setPesticideLoading] = useState(false);
  const [fungicideLoading, setFungicideLoading] = useState(false);
  const [otherLoading, setOtherLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pesticidePage, setPesticidePage] = useState(1);
  const [fungicidePage, setFungicidePage] = useState(1);
  const [otherPage, setOtherPage] = useState(1);
  const [companyId, setCompanyId] = useState(() => {
    if (typeof window !== 'undefined') {
      const storedCompanyId = localStorage.getItem('activeCategory');
      return storedCompanyId ? parseInt(storedCompanyId) : 0;
    }
    return 0;
  });
  const [categoryId, setCategoryId] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('categoryId') ? parseInt(localStorage.getItem('categoryId')) : null;
    }
    return null;
  });
  const itemsPerPage = 8;
  const searchParams = useSearchParams();

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const storedCategoryId = localStorage.getItem('categoryId');
      if (storedCategoryId) {
        const newCategoryId = parseInt(storedCategoryId);
        setCategoryId(newCategoryId);
        const tabId = newCategoryId ? `liton_tab_3_${newCategoryId + 1}` : 'liton_tab_3_1';
        const tabLink = document.querySelector(`a[href="#${tabId}"]`);
        if (tabLink) {
          tabLink.click();
        }
      }
    }
  }, []);

  useEffect(() => {
    const handleStorageChange = () => {
      const storedCategoryId = localStorage.getItem('categoryId');
      if (storedCategoryId) {
        const newCategoryId = parseInt(storedCategoryId);
        setCategoryId(newCategoryId);
        const tabId = newCategoryId ? `liton_tab_3_${newCategoryId + 1}` : 'liton_tab_3_1';
        const tabLink = document.querySelector(`a[href="#${tabId}"]`);
        if (tabLink) {
          tabLink.click();
        }
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  useEffect(() => {
    if (categoryId !== null) {
      const tabId = `liton_tab_3_${categoryId + 1}`;
      const tabLink = document.querySelector(`a[href="#${tabId}"]`);
      if (tabLink) {
        tabLink.click();
      }
    }
  }, [categoryId]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const params = {
          page: currentPage - 1,
          size: itemsPerPage,
        };
        
        if (companyId !== 0) {
          if (companyId === 2 || companyId === 5) {
            params.companyId = 2;
          } else {
            params.companyId = companyId;
          }
        }

        const productsRes = await get("/products/search", null, { params });
        setData(productsRes);
      } catch (error) {
        console.error("Error fetching data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [currentPage, companyId]);

  useEffect(() => {
    const fetchPesticideData = async () => {
      try {
        setPesticideLoading(true);
        const params = {
          page: pesticidePage - 1,
          size: itemsPerPage,
          categoryId: 1
        };
        
        if (companyId !== 0) {
          if (companyId === 2 || companyId === 5) {
            params.companyId = 2;
          } else {
            params.companyId = companyId;
          }
        }

        const productsRes = await get("/products/search", null, { params });
        setPesticideData(productsRes);
      } catch (error) {
        console.error("Error fetching pesticide data:", error);
      } finally {
        setPesticideLoading(false);
      }
    };

    fetchPesticideData();
  }, [pesticidePage, companyId]);

  useEffect(() => {
    const fetchFungicideData = async () => {
      try {
        setFungicideLoading(true);
        const params = {
          page: fungicidePage - 1,
          size: itemsPerPage,
          categoryId: 2
        };
        
        if (companyId !== 0) {
          if (companyId === 2 || companyId === 5) {
            params.companyId = 2;
          } else {
            params.companyId = companyId;
          }
        }

        const productsRes = await get("/products/search", null, { params });
        setFungicideData(productsRes);
      } catch (error) {
        console.error("Error fetching fungicide data:", error);
      } finally {
        setFungicideLoading(false);
      }
    };

    fetchFungicideData();
  }, [fungicidePage, companyId]);

  useEffect(() => {
    const fetchOtherData = async () => {
      try {
        setOtherLoading(true);
        const params = {
          page: otherPage - 1,
          size: itemsPerPage,
          categoryId: 3
        };
        
        if (companyId !== 0) {
          if (companyId === 2 || companyId === 5) {
            params.companyId = 2;
          } else {
            params.companyId = companyId;
          }
        }

        const productsRes = await get("/products/search", null, { params });
        setOtherData(productsRes);
      } catch (error) {
        console.error("Error fetching other data:", error);
      } finally {
        setOtherLoading(false);
      }
    };

    fetchOtherData();
  }, [otherPage, companyId]);

  const allProducts = data?.products || [];
  const totalPages = Math.ceil((data?.totalElements || 0) / itemsPerPage);

  const pesticideProducts = pesticideData?.products || [];
  const totalPesticidePages = Math.ceil((pesticideData?.totalElements || 0) / itemsPerPage);

  const fungicideProducts = fungicideData?.products || [];
  const totalFungicidePages = Math.ceil((fungicideData?.totalElements || 0) / itemsPerPage);

  const otherProducts = otherData?.products || [];
  const totalOtherPages = Math.ceil((otherData?.totalElements || 0) / itemsPerPage);

  const handlePageChange = (pageNumber) => {
    setCurrentPage(pageNumber);
    const productsSection = document.getElementById('products-section');
    if (productsSection) {
      const offset = 100;
      const elementPosition = productsSection.getBoundingClientRect().top;
      const currentScroll = window.pageYOffset;
      const offsetPosition = elementPosition + window.pageYOffset;
      
      if (currentScroll < 300) {
        window.scrollTo({
          top: offsetPosition - 200,
          behavior: scrollBehavior()
        });
      } else {
        window.scrollTo({
          top: offsetPosition - 62,
          behavior: scrollBehavior()
        });
      }
    }
  };

  const filterProducts = (category) => {
    setCategoryId(category);
    if (typeof window !== 'undefined') {
      localStorage.setItem('categoryId', category ? category.toString() : '');
    }
    
    // Reset về trang 1 cho tất cả các tab
    setCurrentPage(1);
    setPesticidePage(1);
    setFungicidePage(1);
    setOtherPage(1);
    
    setActiveNavbar(category ? category.toString() : null);
    
    const tabId = category ? `liton_tab_3_${category + 1}` : 'liton_tab_3_1';
    const tabLink = document.querySelector(`a[href="#${tabId}"]`);
    if (tabLink) {
      tabLink.click();
    }
  };

  const handlePesticidePageChange = (pageNumber) => {
    setPesticidePage(pageNumber);
    const productsSection = document.getElementById('products-section');
    if (productsSection) {
      const offset = 100;
      const elementPosition = productsSection.getBoundingClientRect().top;
      const currentScroll = window.pageYOffset;
      const offsetPosition = elementPosition + window.pageYOffset;
      
      if (currentScroll < 300) {
        window.scrollTo({
          top: offsetPosition - 200,
          behavior: scrollBehavior()
        });
      } else {
        window.scrollTo({
          top: offsetPosition - 62,
          behavior: scrollBehavior()
        });
      }
    }
  };

  const handleFungicidePageChange = (pageNumber) => {
    setFungicidePage(pageNumber);
    const productsSection = document.getElementById('products-section');
    if (productsSection) {
      const offset = 100;
      const elementPosition = productsSection.getBoundingClientRect().top;
      const currentScroll = window.pageYOffset;
      const offsetPosition = elementPosition + window.pageYOffset;
      
      if (currentScroll < 300) {
        window.scrollTo({
          top: offsetPosition - 200,
          behavior: scrollBehavior()
        });
      } else {
        window.scrollTo({
          top: offsetPosition - 62,
          behavior: scrollBehavior()
        });
      }
    }
  };

  const handleOtherPageChange = (pageNumber) => {
    setOtherPage(pageNumber);
    const productsSection = document.getElementById('products-section');
    if (productsSection) {
      const offset = 100;
      const elementPosition = productsSection.getBoundingClientRect().top;
      const currentScroll = window.pageYOffset;
      const offsetPosition = elementPosition + window.pageYOffset;
      
      if (currentScroll < 300) {
        window.scrollTo({
          top: offsetPosition - 200,
          behavior: scrollBehavior()
        });
      } else {
        window.scrollTo({
          top: offsetPosition - 62,
          behavior: scrollBehavior()
        });
      }
    }
  };

  const handleCompanyChange = (newCompanyId) => {
    setCompanyId(newCompanyId);
    if (typeof window !== 'undefined') {
      localStorage.setItem('activeCategory', newCompanyId.toString());
    }
  };

  const renderProducts = (products, isLoading) => {
    if (isLoading) {
      return (
        <div className="flex flex-col items-center justify-center py-[50px] md:py-[215px]">
          <div className="relative">
            <div className="animate-spin rounded-full h-[40px] w-[40px] border-4 border-[#80b500] border-t-transparent"></div>
          </div>
        </div>
      );
    } else {
      if (products?.length > 0) {
        return (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {products?.map((product) => (
              <div key={product.id}>
                <ProductCardPrimary product={product} />
              </div>
            ))}
          </div>
        );
      } else {
        return (
          <div className="text-center py-[50px] md:py-[215px]">
            <h3 className="text-gray-500">Không có sản phẩm nào</h3>
          </div>
        );
      }
    }
  };

  return (
    <section>
      <div
        style={{
          background: 'linear-gradient(to bottom, #fafbf7, #fcfdf9)',
          position: 'relative',
          zIndex: 1
        }}
        className={`ltn__product-tab-area ltn__product-gutter pb-70 ${
          pt ? pt : "pt-115"
        }`}
      >
        <div className="container">
          <div className="row">
            <div className="col-lg-12">
              <div
                className={`section-title-area  ${
                  type === 2
                    ? ""
                    : isSmallTitle
                    ? "text-center"
                    : "ltn__section-title-2 text-center"
                }`}
              >
                <div className="flex justify-center">
                  <div className="flex items-center">
                    <div className="w-[140px] md:w-[220px]">
                      <ShopShortSelect setArrangeInput={handleCompanyChange} />
                    </div>
                    <div className="text-[40px] font-bold">
                      {title ? title : "Products"}
                    </div>
                  </div>
                </div>
                {desc ? (
                  <p>
                    A highly efficient slip-ring scanner for {"today's"}{" "}
                    diagnostic requirements.
                  </p>
                ) : (
                  ""
                )}
              </div>
              <div
                className={`ltn__tab-menu ltn__tab-menu-2 ${
                  type === 2 ? "ltn__tab-menu-top-right" : ""
                }  text-uppercase text-center`}
              >
                <div className="nav">
                  <Link
                    onClick={() => filterProducts(null)}
                    className="active show"
                    data-bs-toggle="tab"
                    href="#liton_tab_3_1"
                  > 
                    Tất cả
                    <br />
                    <span className="text-sm">
                      (all)
                    </span>
                  </Link>
                  <Link
                    onClick={() => filterProducts(1)}
                    data-bs-toggle="tab"
                    href="#liton_tab_3_2"
                    className=""
                  >
                    Thuốc trừ sâu
                    <br />
                    <span className="text-sm">
                      (pesticide)
                    </span>
                  </Link>
                  <Link
                    onClick={() => filterProducts(2)}
                    data-bs-toggle="tab"
                    href="#liton_tab_3_3"
                    className=""
                  >
                    Thuốc trừ bệnh
                    <br />
                    <span className="text-sm">
                      (fungicide)
                    </span>
                  </Link>
                  {type === 2 ? (
                    ""
                  ) : (
                    <Link
                      onClick={() => filterProducts(3)}
                      data-bs-toggle="tab"
                      href="#liton_tab_3_4"
                      className=""
                    >
                      Thuốc BVTV khác
                      <br />
                      <span className="text-sm">
                        (other)
                      </span>
                    </Link>
                  )}
                </div>
              </div>
              <div className="row">
                <div className="tab-content">
                  <div className="tab-pane fade active show" id="liton_tab_3_1">
                    <div className="ltn__product-tab-content-inner">
                      {renderProducts(allProducts, loading)}
                      {allProducts?.length > 0 && (
                        <Pagination
                          currentPage={currentPage}
                          totalPages={totalPages}
                          onPageChange={handlePageChange}
                        />
                      )}
                    </div>
                  </div>
                  <div className="tab-pane fade" id="liton_tab_3_2">
                    <div className="ltn__product-tab-content-inner">
                      {renderProducts(pesticideProducts, pesticideLoading)}
                      {pesticideProducts?.length > 0 && (
                        <Pagination
                          currentPage={pesticidePage}
                          totalPages={totalPesticidePages}
                          onPageChange={handlePesticidePageChange}
                        />
                      )}
                    </div>
                  </div>
                  <div className="tab-pane fade" id="liton_tab_3_3">
                    <div className="ltn__product-tab-content-inner">
                      {renderProducts(fungicideProducts, fungicideLoading)}
                      {fungicideProducts?.length > 0 && (
                        <Pagination
                          currentPage={fungicidePage}
                          totalPages={totalFungicidePages}
                          onPageChange={handleFungicidePageChange}
                        />
                      )}
                    </div>
                  </div>

                  {type === 2 ? (
                    ""
                  ) : (
                    <div className="tab-pane fade" id="liton_tab_3_4">
                      <div className="ltn__product-tab-content-inner">
                        {renderProducts(otherProducts, otherLoading)}
                        {otherProducts?.length > 0 && (
                          <Pagination
                            currentPage={otherPage}
                            totalPages={totalOtherPages}
                            onPageChange={handleOtherPageChange}
                          />
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Products3;
