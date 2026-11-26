"use client";
import Image from "next/image";
import Link from "next/link";
import React, { useState } from "react";
import { useWishlistContext } from "@/providers/WshlistContext";
import { useCartContext } from "@/providers/CartContext";
import countDataLength from "@/libs/countDataLength";
import { useRouter } from 'next/navigation';
import { useNavbarContext } from "@/providers/NavbarContext";

const MobileMenu = () => {
  const router = useRouter();
  const { wishlistProducts } = useWishlistContext();
  const { cartProducts } = useCartContext();
  const { activeNavbar, setActiveNavbar } = useNavbarContext();
  const totalCartProduct = countDataLength(cartProducts);
  const totalWishlistProduct = countDataLength(wishlistProducts);
  const [hoveredItem, setHoveredItem] = useState(null);

  const handleClick = (path, id) => {
    // Nếu là logo hoặc liên hệ thì chỉ chuyển trang
    if (path === '/about' || !id) {
      router.push(path);
      return;
    }

    // Lưu categoryId vào localStorage
    if (id != 5) {
      localStorage.setItem('categoryId', id);
    }
    
    // Cập nhật activeNavbar trong context
    setActiveNavbar(id);
    
    // Tạo sự kiện storage để thông báo thay đổi
    window.dispatchEvent(new Event('storage'));
    
    router.push(path);
  };

  const navItems = [
    {
      name: "Insecticides",
      path: "/",
      id: '1'
    },
    {
      name: "Fungicides", 
      path: "/",
      id: '2'
    },
    {
      name: "Other crop protection products",
      path: "/",
      id: '3'
    },
    {
      name: "News",
      path: "/blogs-grid",
      id: '5'
    },
  ];

  return (
    <div
      id="ltn__utilize-mobile-menu"
      className="ltn__utilize ltn__utilize-mobile-menu"
    >
      <div className="ltn__utilize-menu-inner ltn__scrollbar">
        <div className="ltn__utilize-menu-head">
          <div className="site-logo">
            <Link href="/">
              <Image src="/img/products/LOGO.jpeg" alt="Logo" width={154} height={42} />
            </Link>
          </div>
          <button className="ltn__utilize-close">×</button>
        </div>
        <div className="ltn__utilize-menu">
          <ul>
            {navItems?.map((item, idx) => (
              <li key={idx}>
                <Link 
                  href={item.path} 
                  onClick={(e) => {
                    e.preventDefault();
                    handleClick(item.path, item.id);
                  }}
                  onMouseEnter={() => setHoveredItem(item.id)}
                  onMouseLeave={() => setHoveredItem(null)}
                  style={{
                    color: activeNavbar === item.id || hoveredItem === item.id ? '#80B500' : '#071c1f',
                    transition: 'color var(--motion-fast), background-color var(--motion-fast), border-color var(--motion-fast), box-shadow var(--motion-fast), transform var(--motion-base)',
                    fontWeight: '700',
                    fontSize: '15px'
                  }}
                >
                  {item.name}
                </Link>
              </li>
            ))}
            <li>
              <Link 
                href="/about"
                onClick={(e) => {
                  e.preventDefault();
                  setActiveNavbar(null);
                  router.push('/about');
                }}
                onMouseEnter={() => setHoveredItem('contact')}
                onMouseLeave={() => setHoveredItem(null)}
                style={{
                  color: activeNavbar === 'contact' || hoveredItem === 'contact' ? '#80B500' : '#071c1f',
                  fontWeight:'600',
                  transition: 'color var(--motion-fast), background-color var(--motion-fast), border-color var(--motion-fast), box-shadow var(--motion-fast), transform var(--motion-base)',
                  fontSize: '15px'
                }}
              >
                Contact
              </Link>
            </li>
          </ul>
        </div>
        <div className="ltn__social-media-2">
          <ul>
            <li>
              <Link href="https://www.facebook.com" title="Facebook">
                <i className="fab fa-facebook-f"></i>
              </Link>
            </li>
            <li>
              <Link href="https://x.com" title="Twitter">
                <i className="fab fa-twitter"></i>
              </Link>
            </li>
            <li>
              <Link href="https://www.linkedin.com" title="Linkedin">
                <i className="fab fa-linkedin"></i>
              </Link>
            </li>
            <li>
              <Link href="https://www.instagram.com" title="Instagram">
                <i className="fab fa-instagram"></i>
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default MobileMenu;
