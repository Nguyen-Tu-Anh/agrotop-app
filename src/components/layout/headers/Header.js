"use client";
import { useEffect, useRef } from "react";
import HeaderTop from "./HeaderTop";
import Logo from "./Logo";
import Navbar from "./Navbar";
import HeaderRight from "./HeaderRight";
import MobileMenu from "./MobileMenu";
import HeaderCart from "./HeaderCart";
import { useHeaderContex } from "@/providers/HeaderContex";
import ButtonOpenMobileMenu from "@/components/shared/buttons/ButtonOpenMobileMenu";
import HeaderSearch from "./HeaderSearch";
import HeaderRight2 from "./HeaderRight2";
import MobileMenuShow from "./MobileMenuShow";
import HeaderBottom from "./HeaderBottom";

const Header = () => {
  const headerBarRef = useRef(null);
  const spacerRef = useRef(null);
  useEffect(() => {
    const bar = headerBarRef.current;
    const spacer = spacerRef.current;
    if (!bar || !spacer) return;
    let active = true;
    const update = () => {
      if (!active || !bar.isConnected || !spacer.isConnected) return;
      spacer.style.height = `${Math.ceil(bar.getBoundingClientRect().height)}px`;
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(bar);
    return () => {
      active = false;
      observer.disconnect();
    };
  }, []);
  const {
    headerStyle,
    headerSize,
    isNotHeaderTop,
    isNotHeaderRight,
    isNotTransparent,
    isTextWhite,
    isStickyOnMobile,
  } = useHeaderContex();
  return (
    <>
      <div>
        <header
          className={`ltn__header-area ${
            headerStyle === 2
              ? "ltn__header-4 ltn__header-6 ltn__header-transparent gradient-color-2"
              : headerStyle === 3
              ? isNotHeaderRight
                ? "ltn__header-4 "
                : "ltn__header-4 ltn__header-7 "
              : headerStyle === 4
              ? "ltn__header-4 ltn__header-6 "
              : headerStyle === 5
              ? "ltn__header-3 section-bg-6"
              : isNotTransparent
              ? "ltn__header-5"
              : " ltn__header-transparent ltn__header-5  "
          } ${isTextWhite ? "gradient-color-2" : ""}`}
        >
          {/* <!-- ltn__header-top-area start --> */}
          {/* {isNotHeaderTop ? "" : <HeaderTop />} */}

          {/* <!-- ltn__header-top-area end --> */}

          {/* <!-- ltn__header-middle-area start --> */}
          <div
            ref={headerBarRef}
            className={`ltn__header-middle-area site-header-bar bg-gradient-to-br from-[#f0f5e6] via-[#e8f3d6] to-[#f7f5eb]  
            ${headerStyle === 5 ? "" : "ltn__header-sticky"} ${
              isStickyOnMobile ? "sticky-active-into-mobile" : ""
            }  
            ${
              headerStyle === 5
                ? ""
                : headerStyle === 2 || isTextWhite
                ? "ltn__sticky-bg-black"
                : "ltn__sticky-bg-white "
            }  
            ${
              isNotHeaderRight
                ? "ltn__logo-right-menu-option"
                : headerStyle === 5
                ? ""
                : headerStyle === 3
                ? ""
                : "ltn__logo-right-menu-option "
            }  ${headerSize === "lg" ? "plr--9" : ""}`}
          >
            <div
              className={headerSize === "lg" ? "container-fluid" : "container"}
            >
              <div className="flex items-center justify-between">
                {/* logo */}
                <div className="shrink-0 w-[140px] sm:w-[175px] md:w-[235px]">
                  <Logo />
                </div>
                {/* navbar */}
                {/* {headerStyle === 5 ? (
                <>
                  <HeaderSearch />{" "}
                </>
              ) : (
                <div className="flex items-center gap-4">
                  <Navbar />
                </div>
              )} */}
                <div className="flex-1 min-w-0">
                  <HeaderSearch />
                </div>
                {/* header right */}

                {/* {isNotHeaderRight ? (
                <ButtonOpenMobileMenu />
              ) : headerStyle === 2 && headerSize === "lg" ? (
                <HeaderRight />
              ) : headerStyle === 2 || headerStyle === 4 ? (
                <ButtonOpenMobileMenu />
              ) : headerStyle === 5 ? (
                <HeaderRight2 />
              ) : (
                <HeaderRight />
              )} */}
                <div className="shrink-0 w-[142px] sm:w-[145px] md:w-[235px]">
                  <HeaderRight2 />
                </div>
              </div>
            </div>
          </div>
          {/* <!-- ltn__header-bottom --> */}
          {headerStyle === 5 ? <HeaderBottom /> : ""}
        </header>
        <div ref={spacerRef} className="h-[74px] md:h-[105px] w-full" aria-hidden="true"></div>
      </div>
      <HeaderCart />
      <MobileMenu />
      <div className="ltn__utilize-overlay"></div>
      {headerStyle === 5 ? <MobileMenuShow /> : ""}
    </>
  );
};

export default Header;
