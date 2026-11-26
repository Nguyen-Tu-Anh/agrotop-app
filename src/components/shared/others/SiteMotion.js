"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

export default function SiteMotion() {
  const pathname = usePathname();

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const seen = new WeakSet();
    const pending = new Set();
    const finishing = new Map();
    let intersections;
    let mutations;

    function reset() {
      intersections?.disconnect();
      mutations?.disconnect();
      pending.forEach(element => element.classList.remove("reveal-pending"));
      pending.clear();
      finishing.forEach((finish, element) => {
        element.removeEventListener("animationend", finish);
        element.classList.remove("reveal-visible");
      });
      finishing.clear();
    }

    function start() {
      reset();
      if (preference.matches || !window.IntersectionObserver) return;

      intersections = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.remove("reveal-pending");
          const element = entry.target;
          const finish = event => {
            if (event.target !== element || event.animationName !== "section-enter") return;
            element.classList.remove("reveal-visible");
            element.removeEventListener("animationend", finish);
            finishing.delete(element);
          };
          finishing.set(element, finish);
          element.addEventListener("animationend", finish);
          element.classList.add("reveal-visible");
          pending.delete(entry.target);
          intersections.unobserve(entry.target);
        }
      }, { threshold: 0, rootMargin: "0px 0px 64px 0px" });

      function register(element) {
        if (seen.has(element)) return;
        seen.add(element);
        // Do not run two animation systems on the same element.
        if (element.classList.contains("animated")) return;
        // Above-the-fold content is available immediately. Nested elements
        // share their parent's reveal rather than accumulating animation delays.
        if (element.parentElement?.closest("[data-reveal]")) return;
        const bounds = element.getBoundingClientRect();
        if (bounds.top < window.innerHeight || !bounds.height) return;
        element.classList.add("reveal-pending");
        pending.add(element);
        intersections.observe(element);
      }

      function scan(root) {
        if (!(root instanceof Element)) return;
        if (root.matches("[data-reveal]")) register(root);
        root.querySelectorAll("[data-reveal]").forEach(register);
      }

      scan(document.body);
      mutations = new MutationObserver(records => {
        for (const element of pending) {
          if (element.isConnected) continue;
          intersections.unobserve(element);
          element.classList.remove("reveal-pending");
          pending.delete(element);
        }
        for (const [element, finish] of finishing) {
          if (element.isConnected) continue;
          element.removeEventListener("animationend", finish);
          element.classList.remove("reveal-visible");
          finishing.delete(element);
        }
        for (const record of records) record.addedNodes.forEach(scan);
      });
      mutations.observe(document.body, { childList: true, subtree: true });
    }

    start();
    preference.addEventListener("change", start);
    return () => {
      preference.removeEventListener("change", start);
      reset();
    };
  }, [pathname]);

  return null;
}
