import ProductDetailsMain from "@/components/layout/main/ProductDetailsMain";
import PageWrapper from "@/components/shared/wrappers/PageWrapper";
import { notFound } from "next/navigation";
import { findProductByCode } from "@/server/products";

export const dynamic = 'force-dynamic';

const ProductDetails = async ({ params }) => {
  const { code } = await params;
  const isExistProducts = await findProductByCode(code);
  if (!isExistProducts) {
    notFound();
  }
  return (
    <PageWrapper
      isNavbarAppointmentBtn={true}
      isNotTransparent={true}
    >
      <ProductDetailsMain type={1} data={isExistProducts}/>
    </PageWrapper>
  );
};

export default ProductDetails;

