"use client";
import { mediaUrl } from "@/libs/mediaUrl";
import countDiscount from "@/libs/countDiscount";
import modifyAmount from "@/libs/modifyAmount";
import { useCartContext } from "@/providers/CartContext";
import { useProductContext } from "@/providers/ProductContext";
import { useWishlistContext } from "@/providers/WshlistContext";
import Image from "next/image";
import Link from "next/link";
import React from "react";

const ProductCardPrimary = ({ product, isShowDisc }) => {
  const {name = '', title = '', price = 0, disc = 0, image = '', id = '', status = '', color = '', images = [], code = '' } = product
    ? product
    : {};
  const { setCurrentProduct } = useProductContext();
  const { netPrice } = countDiscount(price, disc);
  const netPriceModified = modifyAmount(netPrice);
  const priceModified = modifyAmount(price);
  const { addProductToCart } = useCartContext();
  const { addProductToWishlist } = useWishlistContext();

  return (
    <div
      className="ltn__product-item ltn__product-item-3 text-center"
      onMouseEnter={() => product && setCurrentProduct(product)}
    >
      <div className="product-img">
        <Link href={`/products/${code}`}>
          <Image
            className="aspect-square object-cover"
            src={mediaUrl(images?.[0]?.path)}
            alt={name || 'Product image'}
            width={1000}
            height={1000}
            sizes="(max-width: 767px) 50vw, (max-width: 1200px) 33vw, 320px"
          />
        </Link>
        {status || isShowDisc ? (
          // 
          ""
        ) : (
          ""
        )}
        {/* <div className="product-hover-action">
          <ul>
            <li>
              <Link
                href="#"
                title="Quick View"
                data-bs-toggle="modal"
                data-bs-target="#quick_view_modal"
              >
                <i className="far fa-eye"></i>
              </Link>
            </li>{" "}
            <li>
              <Link
                onClick={(e) => {
                  e.preventDefault();
                  addProductToCart({
                    ...product,
                    quantity: 1,
                    color: color,
                  });
                }}
                href="#"
                title="Add to Cart"
                data-bs-toggle="modal"
                data-bs-target="#add_to_cart_modal"
              >
                <i className="fas fa-shopping-cart"></i>
              </Link>
            </li>{" "}
            <li>
              <Link
                onClick={(e) => {
                  e.preventDefault();
                  addProductToWishlist({ ...product, quantity: 1 });
                }}
                href="#"
                title="Wishlist"
                data-bs-toggle="modal"
                data-bs-target="#liton_wishlist_modal"
              >
                <i className="far fa-heart"></i>
              </Link>
            </li>
          </ul>
        </div> */}
      </div>
      <div className="product-info">
        {/* <div className="product-ratting">
          <ul>
            <li>
              <Link href="#">
                <i className="fas fa-star"></i>
              </Link>
            </li>{" "}
            <li>
              <Link href="#">
                <i className="fas fa-star"></i>
              </Link>
            </li>{" "}
            <li>
              <Link href="#">
                <i className="fas fa-star"></i>
              </Link>
            </li>{" "}
            <li>
              <Link href="#">
                <i className="fas fa-star-half-alt"></i>
              </Link>
            </li>{" "}
            <li>
              <Link href="#">
                <i className="far fa-star"></i>
              </Link>
            </li>
          </ul>
        </div> */}
        <h2 className="product-title line-clamp-1">
          <Link href={`/products/${code}`}>{name}</Link>
        </h2>
        {/* <div className="product-price">
          <span>${netPriceModified}</span> <del>${priceModified}</del>
        </div> */}
      </div>
    </div>
  );
};

export default ProductCardPrimary;
