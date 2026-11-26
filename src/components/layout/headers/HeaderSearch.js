import React from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";

const HeaderSearch = () => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [searchValue, setSearchValue] = React.useState(searchParams.get('search') || '');

  React.useEffect(() => {
    // Cập nhật searchValue khi URL thay đổi
    const searchFromQuery = searchParams.get('search');
    setSearchValue(searchFromQuery || '');
  }, [searchParams]);

  const handleSubmit = (e) => {
    e.preventDefault();
    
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
    <div className="col header-contact-serarch-column d-none d-lg-block">
      <div className="header-contact-search">
        <a href="tel:+84968431378" className="header-hotline d-none d-xl-flex" aria-label="Call hotline 0968 431 378">
          <span className="header-hotline-icon" aria-hidden="true"><i className="icon-call" /></span>
          <span className="header-hotline-copy"><span>Support hotline</span><strong>0968 431 378</strong></span>
        </a>
        {/* <!-- header-search-2 --> */}
        <div className="header-search-2 flex-1">
          <form role="search" method="get" action="#" onSubmit={handleSubmit}>
            <input
              type="search"
              aria-label="Search products"
              name="search"
              placeholder="Search products, active ingredients..."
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
    </div>
  );
};

export default HeaderSearch;
