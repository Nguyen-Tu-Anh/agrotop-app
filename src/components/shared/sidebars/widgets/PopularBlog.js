import sliceText from "@/libs/sliceText";
import Image from "next/image";
import Link from "next/link";
import { blogsData } from "@/data/blogs";
import React from "react";
import { makeSlugFromTitle } from "@/libs/makePath";

const PopularBlog = ({ currentBlogId }) => {
  const popularBlogs = blogsData
    ?.filter(blog => blog.id !== currentBlogId)
    ?.sort((a, b) => b?.views - a.views)
    ?.slice(0, 4);
  return (
    <div className="widget ltn__popular-post-widget">
      <h4 className="ltn__widget-title ltn__widget-title-border">
        Popular Feeds
      </h4>
      <ul>
        {popularBlogs?.map(({ id, title, author, publishDate, date, image }, idx) => {
          const slug = makeSlugFromTitle(title);
          return (
            <li key={idx}>
              <div className="popular-post-widget-item clearfix">
                <div className="popular-post-widget-img">
                  <Link href={`/blogs/${slug}`}>
                    <Image className="aspect-square object-cover" src={image} alt="#" width={2000} height={2000}/>
                  </Link>
                </div>
                <div className="popular-post-widget-brief">
                  <h6 className="line-clamp-3">
                    <Link href={`/blogs/${slug}`}>{sliceText(title)}</Link>
                  </h6>
                  <div className="ltn__blog-meta">
                    <ul>
                      <li className="ltn__blog-date">
                        <Link href={`/blogs/${slug}`}>
                          <i className="far fa-calendar-alt"></i>
                          {date}
                        </Link>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export default PopularBlog;
