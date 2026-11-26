"use client";
import { mediaUrl } from "@/libs/mediaUrl";
import countDiscount from "@/libs/countDiscount";
import modifyAmount from "@/libs/modifyAmount";
import Image from "next/image";
import Link from "next/link";
import React from "react";

const TopRatedProductCard = ({ product, isShowDisc }) => {
  const { application, name, title, price, disc, image, id, images, code } = product;

  return (
    <div className="top-rated-product-item clearfix flex items-center">
      <div className="top-rated-product-img">
        <Link href={`/products/${code}`}>
          {images && images.length > 0 ? (
            <Image
              src={mediaUrl(images[0]?.path)}
              alt={name || "Sản phẩm liên quan"}
              width={1000}
              height={1000}
              sizes="80px"
            />
          ) : (
            <Image
              src={mediaUrl(null)}
              alt="No image available"
              width={1000}
              height={1000}
              sizes="80px"
            />
          )}
        </Link>
      </div>
      <div className="top-rated-product-info">
        <h6>
          <Link href={`/products/${code}`}>{name}</Link>
        </h6>
        <div className="related-product-description text-[14px]">
          <span>{application}</span>
        </div>
        {/* <div>
          <Link
            onClick={() => {
              if (typeof window !== "undefined") {
                localStorage.setItem("categoryId", 5);
                window.dispatchEvent(new Event("storage"));
              }
            }}
            href={`/`}
          >
            <span className="bg-[#80b500] text-white px-2 py-1 inline-block cursor-pointer font-[500] text-[14px] hover:bg-[#669900] transition-all duration-300">
              Xem thêm
            </span>
          </Link>
        </div> */}
      </div>
    </div>
  );
};

export default TopRatedProductCard;
