"use client";

import { usePathname } from "next/navigation";

export default function PageTransition({ children }) {
  const pathname = usePathname();

  // A new pathname replays the entrance. Filtering and pagination keep their
  // mounted content, so query-string updates do not animate the entire page.
  return (
    <div key={pathname} className="page-transition">
      {children}
    </div>
  );
}
