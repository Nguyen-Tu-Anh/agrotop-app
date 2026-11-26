"use client";
import ProductDetailsMain from "@/components/layout/main/ProductDetailsMain";
import PageWrapper from "@/components/shared/wrappers/PageWrapper";
import React, { useEffect, useState } from "react";
import { get } from "@/services/service";

export const dynamic = 'force-dynamic';

const ProductDetails2 = () => {
  const [defaultProduct, setDefaultProduct] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const response = await get("/products/search", null, {
          params: {
            page: 0,
            size: 1,
          },
        });
        
        if (response && typeof response === 'object' && Array.isArray(response.products) && response.products.length > 0) {
          setDefaultProduct(response.products[0]);
        } else {
          console.warn("No products found or invalid response format");
          setDefaultProduct(null);
        }
      } catch (error) {
        console.error("Error fetching product:", error);
        setDefaultProduct(null);
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, []);

  // if (loading) {
  //   return (
  //     <PageWrapper
  //       isNotHeaderTop={true}
  //       isHeaderRight={true}
  //       isTextWhite={true}
  //       isNavbarAppointmentBtn={true}
  //     >
  //       <div className="flex items-center justify-center min-h-screen">
  //         <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
  //       </div>
  //     </PageWrapper>
  //   );
  // }

  return (
    <PageWrapper
      isNotHeaderTop={true}
      isHeaderRight={true}
      isTextWhite={true}
      isNavbarAppointmentBtn={true}
    >
      <ProductDetailsMain isNotSidebar={true} type={2} data={defaultProduct} />
    </PageWrapper>
  );
};

export default ProductDetails2;
