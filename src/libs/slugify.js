export function slugify(text) {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')        // Thay thế khoảng trắng bằng dấu gạch ngang
    .replace(/[^\w\-]+/g, '')    // Loại bỏ các ký tự đặc biệt
    .replace(/\-\-+/g, '-')      // Thay thế nhiều dấu gạch ngang liên tiếp bằng một dấu
    .replace(/^-+/, '')          // Loại bỏ dấu gạch ngang ở đầu
    .replace(/-+$/, '');         // Loại bỏ dấu gạch ngang ở cuối
}

export function findBlogBySlug(blogs, slug) {
  return blogs.find(blog => slugify(blog.title) === slug);
} 