"use client";
import { scrollBehavior } from "@/libs/scrollBehavior";
import Image from "next/image";
import React from "react";

const About5 = ({ pt, setSelectedCompany, team2 }) => {
  const handleImageClick = () => {
    if (setSelectedCompany && team2) {
      setSelectedCompany(team2[0]);
      // Scroll to address section
      const addressSection = document.getElementById('address-section');
      if (addressSection) {
        console.log("scroll about5");
        const offset = 100;
        const elementPosition = addressSection.getBoundingClientRect().top;
        const offsetPosition = elementPosition + window.pageYOffset - 135;
        window.scrollTo({
          top: offsetPosition,
          behavior: scrollBehavior()
        });
      }
    }
  };

  return (
    <div className={`ltn__about-us-area ${pt ? pt : "pt-120"} pb-10`}>
      <div className="container">
        {/* Hàng trên: Sứ mệnh & Tầm nhìn */}
        <div className="about-values-grid">
          {/* SỨ MỆNH */}
          <div className="about-value-column">
            <div className="about-value-card">
              <div className="mb-3">
                <span className="about-value-icon">
                  <svg width="32" height="32" fill="none" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z" fill="#729d32"/></svg>
                </span>
              </div>
              <h2 className="section-title ltn__secondary-color mb-2 text-lg font-bold">SỨ MỆNH</h2>
              <p className="text-gray-700 text-sm flex-1 text-justify">
                Chúng tôi nỗ lực mang đến những giải pháp thuốc bảo vệ thực vật an toàn, hiệu quả và thân thiện với môi trường, góp phần nâng cao năng suất cây trồng, bảo vệ sức khỏe cộng đồng và đồng hành cùng sự phát triển bền vững của nền nông nghiệp Việt Nam.
              </p>
            </div>
          </div>
          {/* TẦM NHÌN */}
          <div className="about-value-column">
            <div className="about-value-card">
              <div className="mb-3">
                <span className="about-value-icon">
                  <svg width="32" height="32" fill="none" viewBox="0 0 24 24"><path d="M12 4.5C7.305 4.5 3.5 8.305 3.5 13c0 4.695 3.805 8.5 8.5 8.5s8.5-3.805 8.5-8.5c0-4.695-3.805-8.5-8.5-8.5zm0 15c-3.59 0-6.5-2.91-6.5-6.5S8.41 6.5 12 6.5s6.5 2.91 6.5 6.5-2.91 6.5-6.5 6.5z" fill="#729d32"/></svg>
                </span>
              </div>
              <h2 className="section-title ltn__secondary-color mb-2 text-lg font-bold">TẦM NHÌN</h2>
              <p className="text-gray-700 text-sm flex-1 text-justify">
                Trở thành một trong những doanh nghiệp uy tín và tiên phong trong lĩnh vực sản xuất thuốc bảo vệ thực vật tại Việt Nam, hướng đến việc cung cấp các sản phẩm chất lượng cao, ứng dụng công nghệ tiên tiến, đáp ứng nhu cầu canh tác hiện đại và thân thiện với hệ sinh thái.
              </p>
            </div>
          </div>
        </div>
        {/* Hàng dưới: Tôn chỉ hoạt động */}
        <div className="w-full flex flex-col items-center">
          <div className="about-value-card about-principles-card">
            <div className="mb-3">
              <span className="about-value-icon">
                <svg width="32" height="32" fill="none" viewBox="0 0 24 24"><path d="M12 2a10 10 0 100 20 10 10 0 000-20zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" fill="#729d32"/></svg>
              </span>
            </div>
            <h2 className="section-title ltn__secondary-color mb-2 text-lg font-bold">TÔN CHỈ HOẠT ĐỘNG</h2>
            <ul className="list-disc pl-5 space-y-1 text-gray-700 text-sm text-justify text-left inline-block mx-auto">
              <li>Chất lượng làm gốc: Mọi sản phẩm đều được kiểm soát nghiêm ngặt về chất lượng, đảm bảo hiệu quả và an toàn trong sử dụng.</li>
              <li>Phát triển bền vững: Hướng đến sự cân bằng giữa hiệu quả kinh tế và trách nhiệm với môi trường, cộng đồng.</li>
              <li>Đồng hành cùng nhà nông: Luôn lắng nghe, thấu hiểu và hỗ trợ nông dân trong quá trình canh tác, góp phần tạo nên những mùa vụ thành công.</li>
              <li>Đổi mới liên tục: Không ngừng nghiên cứu, cải tiến sản phẩm và quy trình để đáp ứng nhu cầu ngày càng cao của thị trường nông nghiệp hiện đại.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default About5;
