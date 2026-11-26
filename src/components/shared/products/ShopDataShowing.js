import React from "react";

const ShopDataShowing = ({ label = "All products" }) => {
  return (
    <div
      className="showing-product-number catalog-filter-label"
      role="status"
      aria-live="polite"
      aria-atomic="true"
      title={label}
    >
      <span>{label}</span>
    </div>
  );
};

export default ShopDataShowing;
