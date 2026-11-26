import { listProducts } from "@/server/products";
import Products3 from "./Products3";

const Products3Wrapper = async (props) => {
  let initialProducts = [];
  try {
    const res = await listProducts(new URLSearchParams({ page: '0', size: '40' }));
    initialProducts = res.products || [];
  } catch (error) {
    console.error("Error in Products3Wrapper:", error);
  }
  return <Products3 {...props} initialProducts={initialProducts} />;
};

export default Products3Wrapper;
