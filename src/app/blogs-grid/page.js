import BlogGridMain from "@/components/layout/main/BlogGridMain";
import PageWrapper from "@/components/shared/wrappers/PageWrapper";
import React from "react";

const BlogsGrid = () => {
  return (
    <PageWrapper
      isNavbarAppointmentBtn={true}
      footerBg={"dark"}
      isNotTransparent={true}
    >
      <BlogGridMain />
    </PageWrapper>
  );
};

export default BlogsGrid;
