"use client";
import { mediaUrl } from "@/libs/mediaUrl";
import Image from "next/image";
import { get } from "@/services/service";
import { useEffect, useState } from "react";

const CartStatusModal = ({ product }) => {
  const companyId = product?.companyId;
  const [contacts, setContacts] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const key = `${companyId || ''}:${attempt}`;
  const current = contacts?.key === key ? contacts : null;
  const companyInfo = current?.company;
  const secondCompanyInfo = current?.secondary;
  const loading = Boolean(companyId) && !current;

  useEffect(() => {
    if (!companyId) return;
    const controller = new AbortController();
    let active = true;
    // Keep the original supplemental-contact rule; missing optional records are omitted.
    get('/companies/list', undefined, { signal: controller.signal })
      .then(companies => {
        if (!active) return;
        const company = companies.find(item => Number(item.id) === Number(companyId));
        const secondary = company && Number(companyId) === 2 ? companies.find(item => Number(item.id) === 5) : null;
        setContacts({ key, company: company || null, secondary: secondary || null, error: false });
      })
      .catch(() => {
        if (active) setContacts({ key, company: null, secondary: null, error: true });
      });
    return () => { active = false; controller.abort(); };
  }, [companyId, key]);

  return (
    <div className="ltn__modal-area ltn__add-to-cart-modal-area">
      <div
        style={{ zIndex: 999999 }}
        className="modal fade"
        id="add_to_cart_modal"
        tabIndex="-1"
      >
        <div
          style={{ zIndex: 999999 }}
          className="modal-dialog modal-md"
          role="document"
        >
          <div className="modal-content">
            <div className="modal-header">
              <button
                type="button"
                className="close"
                data-bs-dismiss="modal"
                aria-label="Close"
              >
                <span aria-hidden="true">&times;</span>
              </button>
            </div>
            <div className="modal-body">
              <div className="modal-title text-center mb-3">
                <h3>Contact information</h3>
              </div>
              {loading && <p role="status">Đang tải thông tin liên hệ…</p>}
              {current?.error ? <div role="alert"><p>Không tải được thông tin liên hệ.</p><button type="button" onClick={() => setAttempt(value => value + 1)}>Thử lại</button></div> : !loading && !companyInfo && <p>Chưa có thông tin liên hệ cho công ty của sản phẩm này.</p>}
              {companyInfo && (
                <div className="company-info-modal text-center">
                  <div className="mb-3 flex justify-center">
                    <Image
                      src={
                        product.companyId === 1
                          ? "/img/products/logo-no.png"
                          : mediaUrl(companyInfo.images?.[0]?.path)
                      }
                      alt={`${companyInfo.name} Logo`}
                      width={170}
                      height={80}
                      style={{ objectFit: "contain" }}
                    />
                  </div>
                  <div className="mb-2 font-bold" style={{ fontSize: "16px" }}>
                    {companyInfo.name}
                  </div>
                  <div className="mb-2" style={{ fontSize: "16px" }}>
                    <strong>Address:</strong> {companyInfo.address}
                  </div>
                  <div className="mb-2" style={{ fontSize: "16px" }}>
                    <strong>Phone:</strong>{" "}
                    <span
                      href={`tel:${(companyInfo.phone || "").replace(/\s/g, "")}`}
                      style={{ color: "#e53935", textDecoration: "none" }}
                    >
                      {companyInfo.phone}
                    </span>
                  </div>
                  {companyInfo.email && (
                    <div className="mb-2" style={{ fontSize: "16px" }}>
                      <strong>Email:</strong>{" "}
                      <span
                        href={`mailto:${companyInfo.email}`}
                        style={{ color: "#e53935", textDecoration: "none" }}
                      >
                        {companyInfo.email}
                      </span>
                    </div>
                  )}
                </div>
              )}
              
              {secondCompanyInfo && (
                <div className="company-info-modal text-center mt-4 pt-4 border-t">
                  <div className="mb-3 flex justify-center">
                    <Image
                      src={mediaUrl(secondCompanyInfo.images?.[0]?.path)}
                      alt={`${secondCompanyInfo.name} Logo`}
                      width={170}
                      height={80}
                      style={{ objectFit: "contain" }}
                    />
                  </div>
                  <div className="mb-2 font-bold" style={{ fontSize: "16px" }}>
                    {secondCompanyInfo.name}
                  </div>
                  <div className="mb-2" style={{ fontSize: "16px" }}>
                    <strong>Address:</strong> {secondCompanyInfo.address}
                  </div>
                  <div className="mb-2" style={{ fontSize: "16px" }}>
                    <strong>Phone:</strong>{" "}
                    <span
                      href={`tel:${(secondCompanyInfo.phone || "").replace(/\s/g, "")}`}
                      style={{ color: "#e53935", textDecoration: "none" }}
                    >
                      {secondCompanyInfo.phone}
                    </span>
                  </div>
                  {secondCompanyInfo.email && (
                    <div className="mb-2" style={{ fontSize: "16px" }}>
                      <strong>Email:</strong>{" "}
                      <span
                        href={`mailto:${secondCompanyInfo.email}`}
                        style={{ color: "#e53935", textDecoration: "none" }}
                      >
                        {secondCompanyInfo.email}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CartStatusModal;
