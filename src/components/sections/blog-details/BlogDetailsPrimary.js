"use client";
import { scrollBehavior } from "@/libs/scrollBehavior";
import BlogSidebar from "@/components/shared/sidebars/BlogSidebar";
import Image from "next/image";
import Link from "next/link";
import makePath from "@/libs/makePath";
import BlogCard4 from "@/components/shared/cards/BlogCard4";
import CommonContext from "@/providers/CommonContext";
import useSearch from "@/hooks/useSearch";
import modifyNumber from "@/libs/modifyNumber";
import countCommentLength from "@/libs/countCommentLength";
import sliceText from "@/libs/sliceText";
import { blogsData } from "@/data/blogs";
import { useRouter } from "next/navigation";
import { setActiveCategory, setActiveIngredient, resetSearch } from "@/store/globalState";
import { useNavbarContext } from "@/providers/NavbarContext";
import { useCategoryContext } from "@/providers/CategoryContext";

const BlogDetailsPrimary = ({ blog }) => {
  const blogs = blogsData;
  // get searched blogs
  const {
    searchedItems,
    isShowSearch,
    handleSearch,
    handleSearchString,
    startSearch,
    closeSearch,
    isShowQuickSearchResult,
    setIsShowQuickSearchResult,
  } = useSearch(blogs, `/blogs`);

  const {
    title,
    image,
    id,
    publishDate,
    desc,
    author,
    category,
    comments,
    tags,
    date,
    content,
  } = blog ? blog : {};
  
  const pervBlog = blogs.find(({ id: blogId }) => blogId === id - 1);
  const nextBlog = blogs.find(({ id: blogId }) => blogId === id + 1);
  const { title: prevTitle, id: prevId } = pervBlog ? pervBlog : {};
  const { title: nextTitle, id: nextId } = nextBlog ? nextBlog : {};
  const relatedBlogs = blogs
    ?.filter(({ athor: author2 }) => author2?.name === author?.name)
    ?.slice(0, 2);
  const totalBlogs = blogs?.length;
  const commentsLength = countCommentLength(comments);
  const totalComments = modifyNumber(commentsLength);
  const router = useRouter();
  const { setActiveNavbar } = useNavbarContext();
  const { updateCategoryId } = useCategoryContext();

  const handleHomeClick = (e) => {
    e.preventDefault();
    resetSearch();
    setActiveNavbar && setActiveNavbar(null);
    setActiveCategory(null);
    setActiveIngredient(null);
    updateCategoryId && updateCategoryId(null);
    if (window.location.pathname === "/") {
      window.scrollTo({ top: 0, behavior: scrollBehavior() });
    } else {
      router.push("/");
    }
  };

  return (
    <div className="pt-[10px] md:pt-[20px] ltn__page-details-area ltn__blog-details-area pb-120 bg-gradient-to-b from-[#fafbf7] to-[#fcfdf9]">
      <div className="container">
      <div className="ltn__breadcrumb-list mb-[20px]">
          <ul>
            <li>
              <Link href="/" onClick={handleHomeClick}>Trang chủ</Link>
            </li>{" "}
            <li>
              <Link href="/blogs-grid">Tin tức</Link>
            </li>{" "}
            <li style={{ color: "#80b500" }}>Chi tiết tin tức</li>
          </ul>
        </div>
        <div className="row">
          <div className="col-lg-8">
            <div className="ltn__blog-details-wrap">
              <div className="ltn__page-details-inner ltn__blog-details-inner">
                <div className="ltn__blog-meta">
                  <ul>
                    <li className="ltn__blog-category">
                      <div className="p-2 bg-[#80b500] text-white">
                        {category}
                      </div>
                    </li>
                  </ul>
                </div>
                <h2 className="ltn__blog-title">{title}</h2>
                <div className="ltn__blog-meta">
                  <ul>
                    <li className="ltn__blog-author">
                      <Link href={`/blogs?author=${makePath(author)}`}>
                        <i className="far fa-user"></i>
                        By: {author}
                      </Link>
                    </li>
                    <li className="ltn__blog-date">
                      <i className="far fa-calendar-alt"></i>
                      {date}
                    </li>
                  </ul>
                </div>
                {/* <div>
                  <p>
                    Lorem123 ipsum dolor sit amet, consectetur adipisicing elit,
                    sed do eiusmod tempor incididunt ut labore et dolore magna
                    aliqua. Ut enim ad minim veniam, quis nostrud exercitation
                    ullamco laboris nisi ut aliquip ex ea commodo consequat.
                    Duis aute irure dolor in reprehenderit in voluptate velit
                    esse cillum dolore eu fugiat nulla pariatur. Excepteur sint
                    occaecat cupidatat non proident, sunt in culpa qui officia
                    deserunt mollit anim id est laborum. Sed ut perspiciatis
                    unde omnis iste natus error sit voluptatem accusantium
                    doloremque laudantium, totam rem aperiam, eaque ipsa quae ab
                    illo inventore veritatis et quasi architecto beatae vitae
                    dicta sunt explicabo. Nemo enim ipsam voluptatem quia
                    voluptas sit aspernatur aut odit aut fugit, sed quia
                    consequuntur magni dolores eos qui ratione voluptatem sequi
                    nesciunt. Neque porro quisquam est, qui dolorem ipsum quia
                    dolor sit amet, consectetur, adipisci velit, sed quia non
                    numquam eius modi tempora incidunt ut labore et dolore
                    magnam aliquam quaerat voluptatem.
                  </p>
                  <p>
                    Lorem ipsum dolor sit amet, consectetur adipisicing elit,
                    sed do eiusmod tempor incididunt ut labore et dolore magna
                    aliqua. Ut enim ad minim veniam, quis nostrud exercitation
                    ullamco laboris nisi ut aliquip ex ea commodo consequat.
                    Duis aute irure dolor in reprehenderit in voluptate velit
                    esse cillum dolore eu fugiat nulla pariatur. Excepteur sint
                    occaecat cupidatat non proident, sunt in culpa qui officia
                    deserunt.
                  </p>
                  <Image src={image} alt="Image" width={800} height={478} />
                </div> */}
                <div dangerouslySetInnerHTML={{ __html: content }} />
              </div>
            </div>
          </div>
          <div className="col-lg-4">
            <CommonContext
              value={{
                author,
                searchedItems,
                handleSearch,
                handleSearchString,
                startSearch,
                closeSearch,
                isShowSearch,
                isShowQuickSearchResult,
                setIsShowQuickSearchResult,
              }}
            >
              <BlogSidebar currentBlogId={id} />
            </CommonContext>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BlogDetailsPrimary;
