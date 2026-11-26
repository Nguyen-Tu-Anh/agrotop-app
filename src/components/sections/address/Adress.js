"use client";
import Image from "next/image";

const Adress = ({ company }) => {

  return (
    <div className="ltn__contact-address-area pb-90">
      <div className="container">
        <div className="about-contact-grid">
          <div className="about-contact-column" data-reveal="">
            <div className="ltn__contact-address-item ltn__contact-address-item-3 box-shadow h-100 d-flex flex-column">
              <div className="ltn__contact-address-icon flex items-center justify-center">
                <Image
                  src="/img/icons/10.png"
                  width={84}
                  height={82}
                  alt="Icon Image"
                />
              </div>
              <h3>Email</h3>
              <p className="flex-grow-1">
                {company?.email || "Chưa có thông tin"}
              </p>
            </div>
          </div>
          <div className="about-contact-column" data-reveal="">
            <div className="ltn__contact-address-item ltn__contact-address-item-3 box-shadow h-100 d-flex flex-column">
              <div className="ltn__contact-address-icon flex items-center justify-center">
                <Image
                  src="/img/icons/11.png"
                  width={84}
                  height={82}
                  alt="Icon Image"
                />
              </div>
              <h3>Số điện thoại</h3>
              <p className="flex-grow-1">
                {company?.phone || "Chưa có thông tin"}
              </p>
            </div>
          </div>
          <div className="about-contact-column" data-reveal="">
            <div className="ltn__contact-address-item ltn__contact-address-item-3 box-shadow h-100 d-flex flex-column">
              <div className="ltn__contact-address-icon flex items-center justify-center">
                <Image
                  src="/img/icons/12.png"
                  width={84}
                  height={82}
                  alt="Icon Image"
                />
              </div>
              <h3>Địa chỉ văn phòng</h3>
              <p className="flex-grow-1">
                {company?.address || "Chưa có thông tin"}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Adress;
