import React from "react";

const ArrowButton = ({ onClick, disabled, direction = "left" }) => (
  <button
    onClick={onClick}
    disabled={disabled}
    className={`hover:bg-[#80B500] hover:text-white transition-all duration-300 size-[40px] rounded-full border flex items-center justify-center ${disabled ? "arrow-disabled" : ""}`}
    style={{
      borderRadius: "100%",
      transform: direction === "right" ? "rotate(180deg)" : "none",
    }}
  >
    <i className="fas fa-arrow-left"></i>
  </button>
);

export default ArrowButton; 