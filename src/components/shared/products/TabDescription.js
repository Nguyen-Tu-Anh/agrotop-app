import React from "react";

const TabDescription = ({ description }) => {
  return (
    <div className="ltn__shop-details-tab-content-inner product-description-panel">
      <div className="product-description-body" style={{ textAlign: "justify" }} dangerouslySetInnerHTML={{ __html: description }} />
    </div>
  );
};

export default TabDescription;
