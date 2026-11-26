"use client";
import { scrollBehavior } from "@/libs/scrollBehavior";
import Image from "next/image";
const logoImage1 = "/img/logo.png";
const logoImage2 = "/img/logo-2.png";

import Link from "next/link";
import { useHeaderContex } from "@/providers/HeaderContex";
import { useNavbarContext } from "@/providers/NavbarContext";
import { useRouter } from "next/navigation";
import { useCategoryContext } from "@/providers/CategoryContext";

const Logo = ({ sticky }) => {
  const router = useRouter();
  const { setActiveNavbar } = useNavbarContext();
  const { updateCategoryId } = useCategoryContext();
  const {
    headerStyle,
    headerSize,
    isNotHeaderTop,
    navBg,
    isHeaderSupport,
    isTextWhite,
  } = useHeaderContex();

  const handleLogoClick = (e) => {
    e.preventDefault();
    setActiveNavbar(null);
    updateCategoryId(null);
    
    // Kiểm tra nếu đang ở trang chủ
    if (window.location.pathname === '/') {
      // Reset về trang chủ với URL sạch (không có params)
      router.push('/');
      window.scrollTo({
        top: 0,
        behavior: scrollBehavior()
      });
    } else {
      // Chuyển về trang chủ với URL sạch
      router.push('/');
    }
  };

  return (
    <div className={sticky ? "sticky-logo header-brand" : "header-brand"}>
      <div
        className={`${
          !isHeaderSupport && (headerStyle === 3 || headerStyle === 5)
            ? ""
            : "site-logo-wrap"
        }`}
        style={{ height: "100%" }}
      >
        <div className="site-logo">
          <Link href="/" onClick={handleLogoClick}>
            <Image
              src="/img/products/logo-no.png"
              alt="AGROTOP"
              width={174}
              height={42}
            />
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Logo;
