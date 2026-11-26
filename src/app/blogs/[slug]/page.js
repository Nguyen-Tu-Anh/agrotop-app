import BlogDetailsMain from "@/components/layout/main/BlogDetailsMain";
import PageWrapper from "@/components/shared/wrappers/PageWrapper";
import { notFound } from "next/navigation";
import { blogsData } from "@/data/blogs";
import { makeSlugFromTitle } from "@/libs/makePath";
import React from "react";

const BlogDetails = async ({ params }) => {
  const { slug } = await params;
  
  const isExistBlog = blogsData?.find((blog) => makeSlugFromTitle(blog.title) === slug);
  
  if (!isExistBlog) {
    notFound();
  }
  
  return (
    <PageWrapper
      isNavbarAppointmentBtn={true}
      footerBg={"dark"}
      isNotTransparent={true}
    >
      <BlogDetailsMain blog={isExistBlog} />
    </PageWrapper>
  );
};

export async function generateStaticParams() {
  return blogsData?.map((blog) => ({ 
    slug: makeSlugFromTitle(blog.title) 
  }));
}

export default BlogDetails;
