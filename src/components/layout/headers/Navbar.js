'use client';

const Image = "next/image";
import Link from "next/link";
import { useHeaderContex } from "@/providers/HeaderContex";
import Logo from "./Logo";
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useNavbarContext } from "@/providers/NavbarContext";

const Navbar = () => {
  const router = useRouter();
  const { headerStyle, headerSize, isNavbarAppointmentBtn, isTextWhite } =
    useHeaderContex();
  const { activeNavbar, setActiveNavbar } = useNavbarContext();
  const [hoveredItem, setHoveredItem] = useState(null);

  const handleClick = (path, id) => {
    // Nếu là logo hoặc liên hệ thì chỉ chuyển trang
    if (path === '/about' || !id) {
      router.push(path);
      setActiveNavbar(null);
      return;
    }

    // Lưu categoryId vào localStorage
    if (id != 5) {
      localStorage.setItem('categoryId', id);
    } else {
      localStorage.removeItem('categoryId');
    }
    
    // Cập nhật activeNavbar trong context
    setActiveNavbar(id);
    
    // Tạo sự kiện storage để thông báo thay đổi
    window.dispatchEvent(new Event('storage'));

    // Nếu là tin tức (id=5) hoặc không ở trang home thì chuyển trang
    if (id == 5 || window.location.pathname !== '/') {
      router.push(path);
      return;
    }

    // Nếu đang ở trang home và là mục sản phẩm (id=1,2,3), cuộn đến vị trí tương ứng
    const tabId = `liton_tab_3_${parseInt(id) + 1}`;
    // const tabElement = document.querySelector(`#${tabId}`);
    const tabElement = document.getElementById('products-section');
    
    if (tabElement) {
      const offset = 100; // Điều chỉnh offset nếu cần
      const elementPosition = tabElement.getBoundingClientRect().top;
      const offsetPosition = elementPosition; // Thêm 100px để scroll xuống thêm
      
      // window.scrollTo({
      //   top: offsetPosition,
      //   behavior: scrollBehavior()
      // });

      // Kích hoạt tab tương ứng
      const tabLink = document.querySelector(`a[href="#${tabId}"]`);
      if (tabLink) {
        tabLink.click();
      }
    }
  };

  const navItems = [
    // {
    //   name: "Insecticides",
    //   path: "/",
    //   id: '1',
    //   icon: "fa-solid fa-bug",
    //   engName: "Pesticide"
    // },
    // {
    //   name: "Fungicides", 
    //   path: "/",
    //   id: '2',
    //   icon: "fa-solid fa-virus",
    //   engName: "Fungicide"
    // },
    // {
    //   name: "Other crop protection products",
    //   path: "/",
    //   id: '3',
    //   icon: "fa-solid fa-seedling",
    //   engName: "Other"
    // },
    {
      name: "News",
      path: "/blogs-grid",
      id: '5',
      icon: "fa-solid fa-newspaper",
      engName: "News"
    },
    {
      name: "About us",
      path: "/about",
      id: '6',
      icon: "fa-solid fa-newspaper",
      engName: "News"
    },
  ];

  return (
    <div
      className={`col header-menu-column ${
        headerStyle === 2 || isTextWhite
          ? " menu-color-white"
          : headerStyle === 5
          ? "justify-content-center align-items-center"
          : ""
      }`}
    >
      {headerStyle === 5 ? <Logo sticky={true} /> : ""}
      <div
        className={`header-menu ${
          headerStyle === 5 ? "header-menu-2" : "d-none d-xl-block "
        } `}
      >
        <nav>
          <div className="ltn__main-menu">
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
                      transition: 'color var(--motion-fast), background-color var(--motion-fast), border-color var(--motion-fast), box-shadow var(--motion-fast), transform var(--motion-base)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '0px'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <i className={item.icon} style={{ fontSize: '16px', color: '#80B500' }}></i>
                      <span style={{ 
                        color: activeNavbar === item.id || hoveredItem === item.id ? '#80B500' : '#071c1f',
                        fontWeight: '700',
                        fontSize: '15px'
                      }}>
                        {item.name}
                      </span>
                    </div>
                    <span style={{ 
                      fontSize: '14px', 
                      fontWeight: '500',
                      color: activeNavbar === item.id || hoveredItem === item.id ? '#80B500' : '#071c1f'
                    }}>
                      ({item.engName})
                    </span>
                  </Link>
                </li>
              ))}
              {isNavbarAppointmentBtn ||
              headerSize === "lg" ||
              headerStyle === 2 ||
              headerStyle === 4 ? (
                <li className="special-link text-uppercase">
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
              ) : (
                ""
              )}
            </ul>
          </div>
        </nav>
      </div>
    </div>
  );
};

export default Navbar;
