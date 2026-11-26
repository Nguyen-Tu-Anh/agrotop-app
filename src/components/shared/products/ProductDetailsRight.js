"use client";
import controlModal from "@/libs/controlModal";
import countDiscount from "@/libs/countDiscount";
import modifyAmount from "@/libs/modifyAmount";
import { useCartContext } from "@/providers/CartContext";
import { useWishlistContext } from "@/providers/WshlistContext";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useCommonContext } from "@/providers/CommonContext";
import moment from "moment";
import countCommentLength from "@/libs/countCommentLength";
import modifyNumber from "@/libs/modifyNumber";
import { useProductContext } from "@/providers/ProductContext";
const ProductDetailsRight = ({ product }) => {
  const { setCurrentProduct } = useProductContext();
  // destructure current product
  const { id, title, price, reviews, disc, size, color, code, name, categoryName, composition, application } = product;
  // current Date

  // hooks
  const value = useCommonContext();
  const { addProductToCart } = useCartContext();
  const { addProductToWishlist } = useWishlistContext();
  // dom referance
  // states
  const [quantity, setQuantity] = useState(1);
  const [currentColor, setCurrentColor] = useState(color);
  const [currentSize, setCurrentSize] = useState(size?.toLowerCase());
  const [purchaseDate, setPurchaseDate] = useState(null);
  // varriables
  const { type } = value ? value : {};
  const { netPrice } = countDiscount(price, disc);
  const netPriceModified = modifyAmount(netPrice);
  const priceModified = modifyAmount(price);
  const reviewsLength = countCommentLength(reviews);
  const purchaseDateMilliseconds = moment(purchaseDate)?.valueOf();
  const productToSave = {
    ...product,
    color: currentColor,
    size: currentSize,
    quantity,
    purchaseDate: purchaseDateMilliseconds,
  };

  useEffect(() => {
    const currentDate = Date.now();
    const calanderFormat = moment(currentDate).format("YYYY-MM-DD");
    setPurchaseDate(calanderFormat);

  }, []);
  return (
    <div className="modal-product-info shop-details-info pl-0" id="details">
      <div className="font-[700] text-[24px]">
        {name}
      </div>
      <div className={`modal-product-meta ltn__product-details-menu-1  `}>
        <ul>
          <li>
            <strong>Mã sản phẩm:</strong>{" "}
            <span>
              {code}
            </span>
          </li>
          <li>
            <strong>Phân loại:</strong>{" "}
            <span>
              {categoryName}
            </span>
          </li>
          <li>
            <strong>Công dụng:</strong>{" "}
            <span>
              {application}
            </span>
          </li>
          <li>
            <strong>Thành phần:</strong>{" "}
            <span>
              {composition}
            </span>
          </li>
        </ul>
      </div>
      <div className="ltn__product-details-menu-2 pb-4">
        <ul>
          <li>
            <div className="product-quantity" role="group" aria-label="Số lượng sản phẩm">
              <button type="button" aria-label="Giảm số lượng" disabled={quantity <= 1} onClick={() => setQuantity(value => Math.max(1, value - 1))}>−</button>
              <input type="number" min="1" step="1" aria-label="Số lượng" value={quantity} onChange={event => setQuantity(Math.max(1, parseInt(event.target.value, 10) || 1))} />
              <button type="button" aria-label="Tăng số lượng" onClick={() => setQuantity(value => value + 1)}>+</button>
            </div>
          </li>{" "}
          <li>
            <button
              type="button"
              className="product-contact-button"
              onClick={() => setCurrentProduct(product)}
              data-bs-toggle="modal"
              data-bs-target="#add_to_cart_modal"
            >
              <i className="icon-call" aria-hidden="true" /> <span>Liên hệ tư vấn</span>
            </button>
          </li>
        </ul>
      </div> 
    </div>
  );
};

export default ProductDetailsRight;
