"use client";
import Image from "next/image";
import React from "react";

const ProductCardComingSoon = () => {
  return (
    <div className="ltn__product-item ltn__product-item-3 text-center">
      <div className="product-img">
        <Image
          className="aspect-square object-cover"
          src="/img/products/commingsoon.png"
          alt="Coming Soon"
          width={1000}
          height={1000}
          priority={true}
          loading="eager"
        />
      </div>
      <div className="product-info">
        <h2 className="product-title line-clamp-2">
          Coming Soon
        </h2>
      </div>
    </div>
  );
};

export default ProductCardComingSoon; 