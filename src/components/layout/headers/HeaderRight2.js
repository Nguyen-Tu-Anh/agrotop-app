"use client";
import React, { useState, useEffect, useRef } from "react";
import HeaderCartShow from "./HeaderCartShow";
import Link from "next/link";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useNavbarContext } from "@/providers/NavbarContext";
import { setActiveCategory, setActiveIngredient } from "@/store/globalState";

const HeaderRight2 = () => {
  const searchRef = useRef(null);
  const [searchOpen, setSearchOpen] = useState(false);
  useEffect(() => {
    if (!searchOpen) return;
    searchRef.current?.querySelector('input')?.focus({ preventScroll: true });
    const dismiss = event => {
      if (!searchRef.current?.contains(event.target)) setSearchOpen(false);
    };
    const escape = event => {
      if (event.key === 'Escape') {
        setSearchOpen(false);
        searchRef.current?.querySelector('button')?.focus({ preventScroll: true });
      }
    };
    const desktop = window.matchMedia('(min-width: 992px)');
    const resize = () => { if (desktop.matches) setSearchOpen(false); };
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('keydown', escape);
    desktop.addEventListener('change', resize);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('keydown', escape);
      desktop.removeEventListener('change', resize);
    };
  }, [searchOpen]);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { activeNavbar, setActiveNavbar } = useNavbarContext();
  
  // State cho search input mobile - đồng bộ với URL params
  const [searchValue, setSearchValue] = useState(searchParams.get('search') || '');

  // Cập nhật searchValue khi URL thay đổi
  useEffect(() => {
    const searchFromQuery = searchParams.get('search');
    setSearchValue(searchFromQuery || '');
  }, [searchParams]);

  const navItems = [
    {
      name: "News",
      path: "/blogs-grid",
      id: "5",
      icon: "fa-solid fa-newspaper",
      engName: "News",
    },
    {
      name: "Contact",
      path: "/about",
      id: "contact",
      icon: "fa-solid fa-address-card",
      engName: "Contact",
    },
  ];

  // Kiểm tra pathname để set activeNavbar
  useEffect(() => {
    if (pathname === "/blogs-grid") {
      setActiveNavbar("5");
    } else if (pathname === "/about") {
      setActiveNavbar("contact");
    } else {
      setActiveNavbar(null);
    }
  }, [pathname, setActiveNavbar]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSearchOpen(false);
    
    // Tạo params mới từ searchParams hiện tại
    const params = new URLSearchParams(searchParams.toString());
    
    // Clear category và ingredient khi search
    params.delete('category');
    params.delete('ingredient');
    params.delete('comingSoon');
    
    if (searchValue && searchValue.trim() !== "") {
      params.set('search', searchValue.trim());
    } else {
      params.delete('search');
    }
    
    // Reset về trang 1 khi search
    params.set('page', '1');
    
    if (pathname === "/") {
      // Đã ở trang chủ, chỉ cần cập nhật URL
      router.push(`?${params.toString()}`);
    } else {
      // Chuyển hướng về trang chủ với params
      router.push(`/?${params.toString()}`);
    }
  };

  return (
    <div className="header-actions-column">
      {/* <!-- header-options --> */}
      <div className="header-actions flex justify-end items-center">
        {/* <li className="d-none">
            <div className="ltn__drop-menu ltn__currency-menu">
              <ul>
                <li>
                  <Link href="#" className="dropdown-toggle">
                    <span className="active-currency">USD</span>
                  </Link>
                  <ul>
                    <li>
                      <Link href="#">USD - US Dollar</Link>
                    </li>
                    <li>
                      <Link href="#">CAD - Canada Dollar</Link>
                    </li>
                    <li>
                      <Link href="#">EUR - Euro</Link>
                    </li>
                    <li>
                      <Link href="#">GBP - British Pound</Link>
                    </li>
                    <li>
                      <Link href="#">INR - Indian Rupee</Link>
                    </li>
                    <li>
                      <Link href="#">BDT - Bangladesh Taka</Link>
                    </li>
                    <li>
                      <Link href="#">JPY - Japan Yen</Link>
                    </li>
                    <li>
                      <Link href="#">AUD - Australian Dollar</Link>
                    </li>
                  </ul>
                </li>
              </ul>
            </div>
          </li>{" "} */}
        <div className="d-lg-none">
          <div ref={searchRef} className="header-search-wrap">
            <button type="button" className={`header-search-trigger header-icon-control ${searchOpen ? 'search-open' : ''}`} aria-label="Open or close search" aria-expanded={searchOpen} aria-controls="header-mobile-search" onClick={() => setSearchOpen(open => !open)}>
              <span className="search-icon">
                {/* <i className="icon-search  for-search-show"></i> */}
                <i className="fa-solid fa-magnifying-glass for-search-show"></i>
                <i className="fa-solid fa-xmark for-search-close"></i>
                {/* <i className="icon-cancel  for-search-close"></i> */}
              </span>
            </button>
            <div id="header-mobile-search" className={`header-search-1-form ${searchOpen ? 'search-open' : ''}`} role="region" aria-label="Product search">
              <form role="search" method="get" action="#" onSubmit={handleSubmit}>
                <input
                  type="search"
                  enterKeyHint="search"
                  autoComplete="off"
                  name="search"
                  placeholder="Product name or active ingredient..."
                  aria-label="Search products"
                  value={searchValue}
                  onChange={e => setSearchValue(e.target.value)}
                />
                <button type="submit" aria-label="Search products">
                  <span>
                    <i className="icon-search"></i>
                  </span>
                </button>
              </form>
            </div>
          </div>
        </div>{" "}
        <div className="d-lg-none">
          <div className="ltn__drop-menu user-menu">
            <div>
              <div className="text-[20px]">
                <Link href="/blogs-grid" className="header-icon-control" aria-label="News">
                <i className="fa-regular fa-newspaper"></i>
                </Link>
              </div>
            </div>
          </div>
        </div>{" "}
        <div className="d-lg-none">
          <div className="ltn__drop-menu user-menu">
            <div>
              <div className="text-[20px]">
                <Link href="/about" className="header-icon-control" aria-label="Contact">
                <i className="fa-regular fa-address-card"></i>
                </Link>
              </div>
            </div>
          </div>
        </div>{" "}
        {navItems.map((item) => (
          <div key={item.id} className="header-nav-item d-none d-lg-block">
            <Link className="header-nav-control" href={item.path} aria-current={activeNavbar === item.id ? 'page' : undefined}>
              <i className={item.icon} aria-hidden="true" />
              <span>{item.name}</span>
            </Link>
          </div>
        ))}
        <div className="d-none">
          <div className="mobile-menu-toggle d-lg-none d-none">
            <Link
              href="#ltn__utilize-mobile-menu"
              className="ltn__utilize-toggle"
            >
              <svg viewBox="0 0 800 600">
                <path
                  d="M300,220 C300,220 520,220 540,220 C740,220 640,540 520,420 C440,340 300,200 300,200"
                  id="top"
                ></path>
                <path d="M300,320 L540,320" id="middle"></path>
                <path
                  d="M300,210 C300,210 520,210 540,210 C740,210 640,530 520,410 C440,330 300,190 300,190"
                  id="bottom"
                  transform="translate(480, 320) scale(1, -1) translate(-480, -318) "
                ></path>
              </svg>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HeaderRight2;
