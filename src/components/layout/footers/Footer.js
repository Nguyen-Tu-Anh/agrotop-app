"use client";

import { useFooterContex } from "@/providers/FooterContext";
import Link from "next/link";
import { useState } from "react";

import Copyright2 from "./Copyright2";
import FooterAbout2 from "./FooterAbout2";
import FooterCompany from "./FooterCompany";
import FooterServices2 from "./FooterServices2";
import FooterCustomerCare from "./FooterCustomerCare";
import FooterNewsletter from "./FooterNewsletter";

const Footer = () => {
  const [feedbackData, setFeedbackData] = useState({
    email: "",
    content: ""
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState(null);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFeedbackData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validation
    if (!feedbackData.email.trim() || !feedbackData.content.trim()) {
      setSubmitStatus({ type: 'error', message: 'Vui lòng điền đầy đủ thông tin' });
      return;
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(feedbackData.email)) {
      setSubmitStatus({ type: 'error', message: 'Email không hợp lệ' });
      return;
    }

    setIsSubmitting(true);
    setSubmitStatus(null);

    try {
      const response = await fetch('/api/feedback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(feedbackData),
      });

      await response.json();

      if (response.ok) {
        setSubmitStatus({ type: 'success', message: 'Cảm ơn bạn! Phản hồi đã được gửi thành công.' });
        setFeedbackData({ email: "", content: "" });
      } else {
        setSubmitStatus({ type: 'error', message: response.status === 429 ? 'Bạn gửi quá nhiều yêu cầu. Vui lòng thử lại sau.' : 'Không thể gửi phản hồi. Vui lòng thử lại.' });
      }
    } catch (error) {
      setSubmitStatus({ type: 'error', message: 'Không thể kết nối đến máy chủ. Vui lòng thử lại sau.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <footer className="site-footer relative py-12 overflow-hidden">
      {/* Background with gradient and pattern */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#f0f5e6] via-[#e8f3d6] to-[#f7f5eb] opacity-90"></div>
      <div className="absolute inset-0 bg-[url('/img/pattern.png')] opacity-5"></div>

      <div className="container mx-auto px-4 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-8">
          {/* Company Info */}
          <div className="footer-panel space-y-4">
          <h5 className="text-lg font-semibold text-gray-800 mb-4">
              AGROTOP JOINT STOCK COMPANY
            </h5>

            <p style={{ marginTop: "5px", marginBottom: "5px" }} className="flex items-start text-gray-700">
                <i className="fas fa-map-marker-alt mt-1 mr-3 text-[#80b500]"></i>
                <span style={{textAlign: "justify"}}>
                  52 No.10 Street, Binh Tan Ward, Ho Chi Minh City, Viet Nam
                </span>
              </p>

            <div className="footer-map w-full h-[180px] overflow-hidden shadow-sm">
              <iframe
                title="Agrotop JSC location on Google Maps"
                src="https://www.google.com/maps?q=C%C3%94NG+TY+C%E1%BB%94+PH%E1%BA%A6N+AGROTOP,+52+%C4%90%C6%B0%E1%BB%9Dng+s%E1%BB%91+10,+B%C3%ACnh+T%C3%A2n,+H%E1%BB%93+Ch%C3%AD+Minh&ll=10.8070538,106.5895054&z=18&hl=vi&output=embed"
                width="100%"
                height="100%"
                style={{ border: 0 }}
                allowFullScreen
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              ></iframe>
            </div>
          </div>

          {/* Contact Info */}
          <div className="footer-panel space-y-4">
            <h5 className="text-lg font-semibold text-gray-800 mb-4">
              CÔNG TY CỔ PHẦN AGROTOP
            </h5>
            <div className="space-y-3">
              <p style={{ marginTop: "5px", marginBottom: "5px" }} className="flex items-start text-gray-700">
                <i className="fas fa-map-marker-alt mt-1 mr-3 text-[#80b500]"></i>
                <span>
                52 đường số 10, Phường Bình Tân, TP.HCM
                </span>
              </p>
              <p style={{ marginTop: "5px", marginBottom: "5px" }} className="flex items-center text-gray-700">
                <i className="fas fa-file-invoice mr-3 text-[#80b500]"></i>
                <span>Mã số thuế: 0318754009</span>
              </p>
              <p style={{ marginTop: "5px", marginBottom: "5px" }} className="flex items-center text-gray-700">
                <i className="fas fa-phone mr-3 text-[#80b500]"></i>
                <span className="">
                  0866 508 589 - 0968 431 378
                </span>
              </p>
              <p style={{ marginTop: "5px", marginBottom: "5px" }} className="flex items-center text-gray-700">
                <i className="fas fa-envelope mr-3 text-[#80b500]"></i>
                <span className="">
                  agrotopjsc@gmail.com
                </span>
              </p>
              <p style={{ marginTop: "5px", marginBottom: "0px" }} className="flex items-center text-gray-700">
                <i className="fa-solid fa-globe mr-3 text-[#80b500]"></i>
                <a
                  href="https://agrotop.com.vn"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#80b500] transition-colors"
                >
                  agrotop.com.vn
                </a>
              </p>
            </div>
          </div>

          {/* Feedback Form */}
          <div className="footer-panel space-y-4">
            <h5 className="text-lg font-semibold text-gray-800 mb-4">
              THÔNG TIN GÓP Ý PHẢN HỒI 
            </h5>
            
            <form onSubmit={handleSubmit} className="footer-feedback-form">
              <div>
                <input
                  type="email"
                  name="email"
                  placeholder="Email của bạn"
                  value={feedbackData.email}
                  onChange={handleInputChange}
                  aria-label="Email của bạn"
                  required
                  className="w-full px-3 py-1 border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#80b500] focus:border-transparent bg-white/50 backdrop-blur-sm"
                  disabled={isSubmitting}
                />
              </div>
              
              <div className="relative">
                <textarea
                  rows={3}
                  name="content"
                  placeholder="Nội dung góp ý..."
                  value={feedbackData.content}
                  onChange={handleInputChange}
                  aria-label="Nội dung góp ý"
                  required
                  className="w-full px-[16px] py-3 border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#80b500] focus:border-transparent bg-white/50 backdrop-blur-sm"
                  disabled={isSubmitting}
                />
              </div>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="footer-submit disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? 'Đang gửi...' : 'Gửi phản hồi'}
                </button>
            </form>

            {/* Status Message */}
            {submitStatus && (
              <div role="status" className={`mt-3 p-3 rounded text-sm ${
                submitStatus.type === 'success' 
                  ? 'bg-green-100 text-green-700 border border-green-200' 
                  : 'bg-red-100 text-red-700 border border-red-200'
              }`}>
                {submitStatus.message}
              </div>
            )}
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-4 mt-4">
          <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
            <p className="text-gray-700 text-sm">
              © {new Date().getFullYear()} Agrotop JSC. All rights reserved.
            </p>
            <div className="flex space-x-6">
              <div className="text-gray-700 text-sm transition-colors">
                Điều khoản sử dụng
              </div>
              <div className="text-gray-700 text-sm transition-colors">
                Chính sách bảo mật
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
