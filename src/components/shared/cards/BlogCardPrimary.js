"use client";
import makePath, { makeSlugFromTitle } from "@/libs/makePath";
import sliceText from "@/libs/sliceText";
import Image from "next/image";
import Link from "next/link";
import React from "react";

const BlogCardPrimary = ({ blog }) => {
  const { title, image, id, publishDate, author, category, date } = blog;
  const slug = makeSlugFromTitle(title);
  
  return (
    <div className="ltn__blog-item ltn__blog-item-3 news-card">
      <div className="ltn__blog-img">
        <Link href={`/blogs/${slug}`}>
          <Image className="blog-card-image" src={image} alt={title} width={2000} height={1000} sizes="(max-width: 575px) 100vw, (max-width: 991px) 50vw, 33vw" />
        </Link>
      </div>
      <div className="ltn__blog-brief">
        <div className="ltn__blog-meta">
          <ul>
            <li className="ltn__blog-author">
              <div>
                <i className="far fa-user"></i>by: {author?.name || author}
              </div>
            </li>
            <li className="ltn__blog-tags">
              <div>
                <i className="fas fa-tags"></i>
                {category}
              </div>
            </li>
          </ul>
        </div>
        <h3 className="ltn__blog-title">
          <Link className="line-clamp-2" href={`/blogs/${slug}`}>{title}</Link>
        </h3>
        <div className="ltn__blog-meta-btn">
          <div className="ltn__blog-meta">
            <ul>
              <li className="ltn__blog-date">
                <i className="far fa-calendar-alt"></i>
                {date}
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

export default BlogCardPrimary;
