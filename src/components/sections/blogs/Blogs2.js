"use client";
import BlogCard2 from "@/components/shared/cards/BlogCard2";
import { blogsData } from "@/data/blogs";
import React, { useRef, useState, useEffect } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, Pagination } from "swiper/modules";
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";
import ArrowButton from "@/components/shared/ArrowButton";
import "@/styles/blog-slider.css";

const Blogs2 = ({ type, title, pt, pb }) => {
  const blogs = blogsData?.filter(({ id }) => id < 6);
  const swiperRef = useRef(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(true);
  const [showPagination, setShowPagination] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      setShowPagination(window.innerWidth <= 1350);
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const updateNavState = (swiper) => {
    setCanPrev(!swiper.isBeginning);
    setCanNext(!swiper.isEnd);
  };

  const onSwiper = (swiper) => {
    updateNavState(swiper);
    swiper.on("slideChange", () => updateNavState(swiper));
    swiper.on("breakpoint", () => updateNavState(swiper));
  };

  const goPrev = () => swiperRef.current.swiper.slidePrev();
  const goNext = () => swiperRef.current.swiper.slideNext();

  return (
    <div
      className={`ltn__blog-area  ${pb ? pb : " pb-90"}   ${pt ? pt : "pt-115"}`}
      data-reveal=""
    >
      <div className="">
        <div className="row container mx-auto">
          <div className="col-lg-12">
            <div className="section-title-area ltn__section-title-2 text-center" data-reveal="">
              <h1 className="section-title">
                {title ? title : "Tin Tức"}
              </h1>
            </div>
          </div>
        </div>
        <div className="testt" style={{ position: "relative" }} data-reveal="">
          <div className="relative container">
          <div
            className="button-pre-custom"
          >
            <ArrowButton
              onClick={goPrev}
              direction="left"
            />
          </div>
          <div
            className="button-next-custom"
          >
            <ArrowButton
              onClick={goNext}
              direction="right"
            />
          </div>
            <Swiper
              speed={380}
              className="px-1"
              ref={swiperRef}
              modules={[Navigation, Pagination]}
              spaceBetween={30}
              slidesPerView={3}
              navigation={false}
              pagination={showPagination ? { clickable: true } : false}
              onSwiper={onSwiper}
              loop={true}
              breakpoints={{
                320: {
                  slidesPerView: 1,
                  spaceBetween: 20,
                },
                768: {
                  slidesPerView: 2,
                  spaceBetween: 30,
                },
                1024: {
                  slidesPerView: 3,
                  spaceBetween: 30,
                },
              }}
            >
              {blogsData?.map((blog, idx) => (
                <SwiperSlide key={idx}>
                  <BlogCard2 blog={blog} type={type} />
                </SwiperSlide>
              ))}
            </Swiper>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Blogs2;
