import { mediaUrl } from "@/libs/mediaUrl";
import countDataLength from "@/libs/countDataLength";
import filterItems from "@/libs/filterItems";
import getAllProducts from "@/libs/getAllProducts";
import makePath from "@/libs/makePath";
import modifyNumber from "@/libs/modifyNumber";
import Image from "next/image";
import Link from "next/link";
import React from "react";

const CategoryCard3 = ({ category, isActive, onClick }) => {
  const { title, image, id } = category;

  const totalItems = modifyNumber(
    countDataLength(
      filterItems(
        getAllProducts(),
        title === "Browse all" ? "default" : "category",
        makePath(title),
        true
      )
    )
  );

  return (
    <div
      className={`cursor-pointer ltn__category-item ltn__category-item-3 text-center category-card ${isActive ? "active" : ""} ${id === 1 ? "featured-category" : ""}`}
      onClick={onClick}
      style={{
        padding: '20px',
        background: '#fff',
        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.08)',
        transition: 'color var(--motion-fast), background-color var(--motion-fast), border-color var(--motion-fast), box-shadow var(--motion-fast), transform var(--motion-base)',
        height: '250px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between'
      }}
    >
      <div className="ltn__category-item-img">
        <div className="text-center" style={{ height: '150px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Image
            className="aspect-square object-contain"
            src={mediaUrl(image)}
            alt="Image"
            width={150}
            height={150}
            style={{
              maxWidth: '100%',
              height: 'auto'
            }}
          />
        </div>
      </div>
      <div className="ltn__category-item-name">
        <h5>
          <div className="text-center" style={{
            fontSize: '1.0rem',
            marginTop: '12px',
            height: '40px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>{title}</div>
        </h5>
      </div>
    </div>
  );
};

export default CategoryCard3;
