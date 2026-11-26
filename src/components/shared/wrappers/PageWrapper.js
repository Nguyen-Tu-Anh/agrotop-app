"use client";
import { useEffect } from "react";
import Header from "@/components/layout/headers/Header";
import HeaderContex from "@/providers/HeaderContex";
import CartContextProvider from "@/providers/CartContext";
import Footer from "@/components/layout/footers/Footer";
import FooterContexProvider from "@/providers/FooterContext";
import { CategoryProvider } from "@/providers/CategoryContext";

import main from "@/libs/main";
import WishlistContextProvider from "@/providers/WshlistContext";
import ProductContext from "@/providers/ProductContext";
import PageTransition from "./PageTransition";

const PageWrapper = ({
  children,
  headerStyle,
  headerSize,
  headerTopStyle,
  isNotHeaderTop,
  headerTopBg,
  isHeaderRight,
  isStickyOnMobile,
  isTextWhite,
  navBg,
  isNotHeaderRight,
  isHeaderSupport,
  isNavbarAppointmentBtn,
  isNotTransparent,
  footerBg,
  isCommingSoon,
}) => {
  useEffect(() => {
    return main();
  }, []);
  return (
    <div className="body-wrapper">
      {isCommingSoon ? (
        <PageTransition>{children}</PageTransition>
      ) : (
        <CartContextProvider>
          <WishlistContextProvider>
            <CategoryProvider>
              <HeaderContex
                value={{
                  headerStyle,
                  headerSize,
                  headerTopStyle,
                  isNotHeaderTop,
                  headerTopBg,
                  isTextWhite,
                  isStickyOnMobile,
                  navBg,
                  isHeaderRight,
                  isNotHeaderRight,
                  isHeaderSupport,
                  isNavbarAppointmentBtn,
                  isNotTransparent,
                }}
              >
                <Header />
              </HeaderContex>

              <ProductContext>
                <PageTransition>{children}</PageTransition>
              </ProductContext>
            </CategoryProvider>
          </WishlistContextProvider>

          <FooterContexProvider value={{ footerBg }}>
            <Footer />
          </FooterContexProvider>
        </CartContextProvider>
      )}

    </div>
  );
};

export default PageWrapper;
