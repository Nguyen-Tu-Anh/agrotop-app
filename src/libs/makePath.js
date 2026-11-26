const makePath = (text) => {
  const pathMakeAbleText = text
    .toLowerCase()
    ?.split("/")
    .join(" ")
    .split("&")
    .join(" ");
  return pathMakeAbleText?.split(" ")?.join("_");
};

export default makePath;

export const makeSlugFromTitle = (title) => {
  return title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Loại bỏ dấu tiếng Việt
    .replace(/[^a-z0-9\s-]/g, '') // Chỉ giữ lại chữ cái, số, khoảng trắng và dấu gạch ngang
    .split(' ') // Tách thành các từ
    .slice(0, 6) // Lấy 6 từ đầu
    .join('-') // Nối các từ bằng dấu gạch ngang
    .replace(/-+/g, '-') // Loại bỏ dấu gạch ngang liên tiếp
    .replace(/^-+|-+$/g, ''); // Loại bỏ dấu gạch ngang ở đầu và cuối
};

export const makeTitleFromSlug = (slug) => {
  return slug
    .replace(/-/g, ' ')
    .replace(/\b\w/g, l => l.toUpperCase());
};
