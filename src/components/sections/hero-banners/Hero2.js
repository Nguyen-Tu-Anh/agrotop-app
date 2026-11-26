"use client";
import { scrollBehavior } from "@/libs/scrollBehavior";
import Link from "next/link";

const Hero2 = () => {

  const handleExploreClick = (e) => {
    e.preventDefault();
    const productsSection = document.getElementById('products-section');
    if (productsSection) {
      const elementPosition = productsSection.getBoundingClientRect().top;
      const currentScroll = window.pageYOffset;
      const offsetPosition = elementPosition + window.pageYOffset;
      window.scrollTo({
        top: offsetPosition - 200,
        behavior: scrollBehavior()
      });
    }
  };

  return (
    <div style={{backgroundImage: "url('/img/products/banner-home.jpg')", backgroundSize: "cover", backgroundPosition: "center center"}} className="bg-[#f7f5eb] w-full min-h-[500px] flex items-center justify-center">
      <div className="container flex flex-col md:flex-row items-center justify-between py-[200px]">
        {/* Cột trái: Text */}
        <div className="flex-1 md:pr-10 w-full md:w-auto mb-10 md:mb-0">
          <h6
          style={{color: "white"}}
            className="font-bold text-[20px] mb-6 flex items-center"
            data-reveal=""
          >
          </h6>
          <div
            className="text-[40px] md:text-[64px] leading-tight m-0"
            data-reveal=""
          >
            <h1 style={{color: "white"}} className="slide-title animated ">
              Giải Pháp <br /> Nông Nghiệp <br /> Thông Minh
            </h1>
          </div>
          <div
            className="btn-wrapper animated"
            data-reveal=""

            style={{color: "white"}}
          >
            Cung cấp sản phẩm chất lượng cao cho mọi nhu cầu canh tác
          </div>
          <div
            data-reveal=""
          >
            <Link
              href="/shop"
              className="theme-btn-1 btn btn-effect-1 text-uppercase mt-5"
              onClick={handleExploreClick}
            >
              Explore Products
            </Link>
          </div>
        </div>
        {/* Cột phải: Ảnh */}
        <div className="flex-1 flex justify-center w-full md:w-auto">
          {/* <Image
            src="/img/slider/21.png"
            alt="#"
            width={600}
            height={437}
            className="max-w-full h-auto"
          /> */}
        </div>
      </div>
    </div>
  );
};

export default Hero2;
