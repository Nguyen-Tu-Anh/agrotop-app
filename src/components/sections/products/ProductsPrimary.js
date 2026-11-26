"use client";
import ProductCardPrimary from "@/components/shared/cards/ProductCardPrimary";
import ProductCardPrimary2 from "@/components/shared/cards/ProductCardPrimary2";
import Nodata from "@/components/shared/no-data/Nodata";
// import Pagination from "@/components/shared/paginations/Pagination";
import ShopDataShowing from "@/components/shared/products/ShopDataShowing";
import ShopShortSelect from "@/components/shared/products/ShopShortSelect";
import ProductSidebar from "@/components/shared/sidebars/ProductSidebar";
import usePagination from "@/hooks/usePagination";
import filterItems from "@/libs/filterItems";
import { useCommonContext } from "@/providers/CommonContext";
import Link from "next/link";
import React, { useEffect, useId, useRef, useState } from "react";
import { get } from "@/services/service";
import Pagination from "@/components/shared/Pagination";
import ProductCardComingSoon from "@/components/shared/cards/ProductCardComingSoon";
import { useRouter, useSearchParams } from "next/navigation";
import { scrollBehavior } from "@/libs/scrollBehavior";

const PAGE_SIZE = 12;

const ProductsPrimary = ({ isSidebar, currentTapId }) => {
  const [arrangeInput, setArrangeInput] = useState("default");
  const [currentTab, setCurrentTab] = useState(currentTapId ? currentTapId : 0);
  const router = useRouter();
  const searchParams = useSearchParams();
  const catalogLayoutRef = useRef(null);
  const productsColumnRef = useRef(null);
  const filterPanelRef = useRef(null);
  const filterToggleRef = useRef(null);
  const filterPanelId = useId();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [sidebarCatalog, setSidebarCatalog] = useState({
    categories: [],
    ingredientsByCategory: {},
  });

  // Read the selection directly from the URL, including browser Back/Forward.
  const selectedCategoryId = Number(searchParams.get('category'));
  const selectedIngredientId = Number(searchParams.get('ingredient'));
  const selectedIngredient = Object.values(sidebarCatalog.ingredientsByCategory)
    .flat()
    .find((ingredient) => ingredient.id === selectedIngredientId);
  const selectedCategory = sidebarCatalog.categories.find(
    (category) => category.id === (selectedCategoryId || selectedIngredient?.categoryId)
  );
  const selectionLabel = [
    selectedCategory?.name || (selectedCategoryId ? `Category ${selectedCategoryId}` : ''),
    selectedIngredient?.name || (selectedIngredientId ? `Active ingredient ${selectedIngredientId}` : ''),
  ].filter(Boolean).join(' / ') || (
    searchParams.get('search')?.trim()
      ? `Results for “${searchParams.get('search').trim()}”`
      : 'All products'
  );

  // Lấy page hiện tại từ query, mặc định là 1 (hiển thị cho người dùng), logic code vẫn dùng từ 0
  const pageFromQuery = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
  const [currentPage, setCurrentPage] = useState(pageFromQuery - 1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showLoading, setShowLoading] = useState(false);
  
  // Lấy các tham số từ URL thay vì global state
  const [ingredientId, setIngredientId] = useState(parseInt(searchParams.get('ingredient') || '0'));
  const [categoryId, setCategoryId] = useState(parseInt(searchParams.get('category') || '0'));
  const [products, setProducts] = useState([]);
  const [keySearch, setKeySearch] = useState(searchParams.get('search') || '');
  const [isComingSoon, setIsComingSoon] = useState(searchParams.get('comingSoon') === 'true');
  const [showNoData, setShowNoData] = useState(false);

  const { filteredProducts } = useCommonContext();

  const arrangedProducts = filterItems(
    filteredProducts,
    arrangeInput,
    arrangeInput
  );

  const tabControllers = ["fas fa-th-large"];

  useEffect(() => {
    const layout = catalogLayoutRef.current;
    const header = document.querySelector('.ltn__header-middle-area');
    if (!layout || !header) return;

    // The fixed header covers the viewport's top edge. Measure its actual size
    // so the toolbar stays below it, including after fonts load or resizing.
    const updateHeaderOffset = () => {
      const offset = getComputedStyle(header).position === 'fixed'
        ? Math.max(0, Math.ceil(header.getBoundingClientRect().bottom))
        : 0;
      layout.style.setProperty('--catalog-header-height', `${offset}px`);
    };
    updateHeaderOffset();
    const observer = new ResizeObserver(updateHeaderOffset);
    observer.observe(header);
    window.addEventListener('resize', updateHeaderOffset);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateHeaderOffset);
    };
  }, []);

  useEffect(() => {
    if (!mobileFiltersOpen) return;
    const mobileLayout = window.matchMedia('(max-width: 991px)');
    const toolbar = filterToggleRef.current?.closest('.ltn__shop-options');
    let layoutFrame;
    const positionPanel = () => {
      if (!toolbar || !filterPanelRef.current) return;
      const viewportHeight = window.visualViewport?.height || window.innerHeight;
      const headerHeight = parseFloat(getComputedStyle(catalogLayoutRef.current).getPropertyValue('--catalog-header-height')) || 0;
      const top = Math.min(Math.ceil(toolbar.getBoundingClientRect().bottom) + 8, Math.max(headerHeight + 8, viewportHeight - 240));
      filterPanelRef.current.style.setProperty('--catalog-filter-panel-top', `${top}px`);
      filterPanelRef.current.style.setProperty('--catalog-filter-viewport-height', `${viewportHeight}px`);
    };
    const queuePositionPanel = () => {
      if (layoutFrame) return;
      layoutFrame = requestAnimationFrame(() => {
        layoutFrame = null;
        positionPanel();
      });
    };
    const close = () => setMobileFiltersOpen(false);
    const handleOutsideInteraction = (event) => {
      if (!filterPanelRef.current?.contains(event.target) &&
          !filterToggleRef.current?.contains(event.target)) close();
    };
    const handleEscape = (event) => {
      if (event.key !== 'Escape') return;
      close();
      filterToggleRef.current?.focus({ preventScroll: true });
    };
    const handleLayoutChange = () => {
      if (!mobileLayout.matches) close();
    };
    positionPanel();
    const observer = new ResizeObserver(queuePositionPanel);
    if (toolbar) observer.observe(toolbar);
    filterPanelRef.current?.querySelector('button')?.focus({ preventScroll: true });
    document.addEventListener('pointerdown', handleOutsideInteraction);
    document.addEventListener('focusin', handleOutsideInteraction);
    document.addEventListener('keydown', handleEscape);
    mobileLayout.addEventListener('change', handleLayoutChange);
    // The mobile toolbar scrolls naturally; dismiss its popup when the page moves.
    window.addEventListener('scroll', close, { passive: true });
    window.addEventListener('resize', queuePositionPanel);
    window.visualViewport?.addEventListener('resize', queuePositionPanel);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(layoutFrame);
      document.removeEventListener('pointerdown', handleOutsideInteraction);
      document.removeEventListener('focusin', handleOutsideInteraction);
      document.removeEventListener('keydown', handleEscape);
      mobileLayout.removeEventListener('change', handleLayoutChange);
      window.removeEventListener('scroll', close);
      window.removeEventListener('resize', queuePositionPanel);
      window.visualViewport?.removeEventListener('resize', queuePositionPanel);
    };
  }, [mobileFiltersOpen]);

  const closeMobileFilters = () => {
    setMobileFiltersOpen(false);
    filterToggleRef.current?.focus({ preventScroll: true });
  };

  const handleSidebarSelection = () => {
    if (window.matchMedia('(max-width: 991px)').matches) closeMobileFilters();
    requestAnimationFrame(() => {
      productsColumnRef.current?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
    });
  };
  
  useEffect(() => {
    setCurrentPage(pageFromQuery - 1);
     
  }, [pageFromQuery]);

  // Cập nhật state khi URL thay đổi
  useEffect(() => {
    const searchFromQuery = searchParams.get('search');
    const categoryFromQuery = parseInt(searchParams.get('category') || '0');
    const ingredientFromQuery = parseInt(searchParams.get('ingredient') || '0');
    const comingSoonFromQuery = searchParams.get('comingSoon') === 'true';
    
    setKeySearch(searchFromQuery || '');
    setCategoryId(categoryFromQuery);
    setIngredientId(ingredientFromQuery);
    setIsComingSoon(comingSoonFromQuery);
  }, [searchParams]);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;
    let loadingTimer;
    const fetchData = async () => {
      if (isComingSoon) {
        setProducts([]);
        setTotalPages(0);
        setTotalElements(0);
        setShowNoData(false);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setShowLoading(false);
        setShowNoData(false);
        
        // Avoid flashing a spinner for responses that are already fast.
        loadingTimer = setTimeout(() => {
          setShowLoading(true);
        }, 140);

        const params = {
          page: currentPage,
          size: PAGE_SIZE,
        };
        if (ingredientId && ingredientId !== 0) {
          params.ingredientId = ingredientId;
        }
        if (categoryId && categoryId !== 0) {
          params.categoryId = categoryId;
        }
        if (keySearch && keySearch.trim() !== "") {
          params.name = keySearch.trim();
        }

        const data = await get("/products/search", null, { params, signal: controller.signal });
        if (cancelled) return;
        setProducts(data.products);
        setTotalPages(data.totalPages);
        setTotalElements(data.totalElements);
      } catch (error) {
        if (!cancelled) console.error("Error fetching products:", error);
      } finally {
        clearTimeout(loadingTimer);
        if (!cancelled) {
          setShowLoading(false);
          setLoading(false);
        }
      }
    };
    fetchData();
    return () => {
      cancelled = true;
      controller.abort();
      clearTimeout(loadingTimer);
    };
  }, [currentPage, ingredientId, categoryId, keySearch, isComingSoon]);

  useEffect(() => {
    setShowNoData(!loading && !showLoading && products.length === 0 && !isComingSoon);
  }, [loading, showLoading, products.length, isComingSoon]);

  // Khi đổi trang, cập nhật query trên URL (hiển thị cho người dùng từ 1)
  const handlePageChange = (page) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('page', page + 1);
    // Giữ nguyên các params khác
    if (keySearch && keySearch.trim() !== "") {
      params.set('search', keySearch.trim());
    }
    if (categoryId && categoryId !== 0) {
      params.set('category', categoryId.toString());
    }
    if (ingredientId && ingredientId !== 0) {
      params.set('ingredient', ingredientId.toString());
    }
    if (isComingSoon) {
      params.set('comingSoon', 'true');
    }
    router.push(`?${params.toString()}`, { scroll: false });
    productsColumnRef.current?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
  };
  
  return (
    <div className="bg-gradient-to-b from-[#fafbf7] to-[#fcfdf9] pt-[50px] ltn__product-area ltn__product-gutter pb-120">
      <div className="container">
        <div ref={catalogLayoutRef} className={`row catalog-layout ${isSidebar === false ? '' : 'catalog-layout--sidebar'}`}>
          <div
            ref={productsColumnRef}
            className={`catalog-products-column px-[15px] ${
              isSidebar === false ? "col-lg-12" : "col-lg-8"
            }  ${isSidebar === "left" ? "order-lg-2 " : ""}`}
          >
            {/* The toolbar and full-size cards scroll naturally with the page. */}
            <div className="ltn__shop-options">
              <ul>
                <li className="catalog-grid-control">
                  <div className="ltn__grid-list-tab-menu ">
                    <div className="nav">
                      {tabControllers?.map((iconName, idx) => (
                        <Link
                          key={idx}
                          onClick={() => setCurrentTab(idx)}
                          className={idx === currentTab ? "active " : ""}
                          data-bs-toggle="tab"
                          href={`#liton_product_${idx + 1}`}
                        >
                          <i className={iconName}></i>
                        </Link>
                      ))}
                    </div>
                  </div>
                </li>
                {isSidebar !== false && (
                  <li className="catalog-mobile-filter-control">
                    <button
                      ref={filterToggleRef}
                      type="button"
                      className="catalog-filter-toggle"
                      aria-label={mobileFiltersOpen ? 'Close active ingredient filters' : 'Open active ingredient filters'}
                      title="Filter by active ingredient"
                      aria-expanded={mobileFiltersOpen}
                      aria-controls={filterPanelId}
                      data-active={Boolean(selectedCategoryId || selectedIngredientId)}
                      onClick={() => setMobileFiltersOpen((open) => !open)}
                    >
                      <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M4 5h16l-6 7v6l-4 2v-8L4 5Z" />
                      </svg>
                    </button>
                  </li>
                )}
                <li className="catalog-selection">
                  <ShopDataShowing label={selectionLabel} />
                </li>
                {isSidebar !== "left" && isSidebar !== false && (
                  <li>
                    <ShopShortSelect setArrangeInput={setArrangeInput} />
                  </li>
                )}
              </ul>
            </div>
            <div id="product-results" className="tab-content product-results" aria-busy={loading}>
              {loading && showLoading && products.length > 0 && (
                <div role="status" className="product-refresh-status">
                  <span className="animate-spin rounded-full h-4 w-4 border-2 border-[#80b500] border-t-transparent" aria-hidden="true" />
                  <span>Updating…</span>
                </div>
              )}
              {isComingSoon ? (
                <div className="catalog-products-grid grid grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-3">
                  <div className="product-enter">
                    <ProductCardComingSoon />
                  </div>
                  {/* <ProductCardComingSoon /> */}
              </div>
              ) : loading && showLoading && products.length === 0 ? (
                <div role="status" aria-label="Loading products" className="catalog-initial-loading flex flex-col items-center justify-center py-[50px] md:py-[215px]">
                  <div className="relative">
                    <div className="animate-spin rounded-full h-[40px] w-[40px] border-4 border-[#80b500] border-t-transparent"></div>
                  </div>
                </div>
              ) : products.length > 0 ? (
                <div>
                  <div className="catalog-products-grid grid grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-3">
                    {products?.map((product) => (
                      <div
                        key={product.id}
                        className="product-enter"
                      >
                        <ProductCardPrimary
                          product={product}
                        />
                      </div>
                    ))}
                  </div>
                  {parseInt(totalPages) > 1 ? (
                    <Pagination
                      currentPage={currentPage}
                      totalPages={totalPages}
                      onPageChange={handlePageChange}
                      compact={isSidebar !== false}
                    />
                  ) : (
                    ""
                  )}
                </div>
              ) : showNoData ? (
                <Nodata text={"No Product Found!"} />
              ) : null}
              {/* <div
                className={`tab-pane fade ${currentTab === 1 ? " active" : ""}`}
                id="liton_product_2"
              >
                <div className="ltn__product-tab-content-inner ltn__product-list-view">
                  <div className="row">
                    {currentItems?.map((product, idx) => (
                      <div className="col-lg-12" key={idx}>
                        <ProductCardPrimary2 product={product} />
                      </div>
                    ))}
                  </div>
                </div>
              </div> */}
            </div>
          </div>
          {isSidebar === false ? (
            ""
          ) : (
            <div
              ref={filterPanelRef}
              id={filterPanelId}
              className={`col-lg-4 catalog-sidebar-column ${mobileFiltersOpen ? 'is-open' : ''}`}
              role={mobileFiltersOpen ? 'region' : undefined}
              aria-label={mobileFiltersOpen ? 'Filter by active ingredient' : undefined}
            >
              <div className="catalog-mobile-filter-heading">
                <strong>Choose an active ingredient</strong>
                <button type="button" className="catalog-filter-toggle" aria-label="Close active ingredient filters" onClick={closeMobileFilters}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                    <path d="m6 6 12 12M18 6 6 18" />
                  </svg>
                </button>
              </div>
              <ProductSidebar onCatalogChange={setSidebarCatalog} onSelection={handleSidebarSelection} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductsPrimary;
