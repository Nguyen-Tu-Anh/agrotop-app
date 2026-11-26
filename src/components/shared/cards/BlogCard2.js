import makePath, { makeSlugFromTitle } from "@/libs/makePath";
import sliceText from "@/libs/sliceText";
import Image from "next/image";
import Link from "next/link";
import React from "react";

const BlogCard2 = ({ blog, type }) => {
  const { title, image, id, publishDate, desc, author, category, content, date } = blog;
  const slug = makeSlugFromTitle(title);
  return (
    <div
      className={`ltn__blog-item  ${
        type === 2 ? "ltn__blog-item-3" : "ltn__blog-item-4 bg-image"
      }`}
      data-bs-bg={image}
    >
      {type === 2 ? (
        <div className="ltn__blog-img">
          <Link className="h-[350px]" href={`/blogs/${slug}`}>
            <Image style={{ objectFit: "cover", height: "280px" }} src={image} alt="#" width={2000} height={1000} />
          </Link>
        </div>
      ) : (
        ""
      )}
      <div className="ltn__blog-brief">
        <div className="ltn__blog-meta">
          <ul>
            <li className="ltn__blog-author">
              <Link href={`/blogs?author_role=${makePath(author)}`}>
                <i className="far fa-user"></i>by: {author}
              </Link>
            </li>
            <li className="ltn__blog-tags  text-capitalize">
              <Link href={`/blogs?category=${makePath(category)}`}>
                <i className="fas fa-tags"></i>
                {category}
              </Link>
            </li>
          </ul>
        </div>
        <h3 className="ltn__blog-title">
          <Link className="line-clamp-2" href={`/blogs/${slug}`}>
            {sliceText(title, 40)}
          </Link>
        </h3>
        {type === 2 ? "" : <p>{sliceText(desc, 110)}</p>}

        <div className="ltn__blog-meta-btn">
          <div className="ltn__blog-meta">
            <ul>
              <li className="ltn__blog-date">
                <i className="far fa-calendar-alt"></i> {date}
              </li>
            </ul>
          </div>
          <div className="ltn__blog-btn">
            <Link href={`/blogs/${slug}`}>Chi tiết</Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BlogCard2;
