"use client";

import { useState } from 'react';
import Image from 'next/image';
import { mediaUrl } from '@/libs/mediaUrl';

export default function ProductImageGallery({ product }) {
  const [activeImage, setActiveImage] = useState(0);
  const paths = [...new Set((product.images || [])
    .filter(image => image.path)
    .map(image => mediaUrl(image.path).replace(/\s/g, '%20')))];
  const images = paths.length ? paths : [mediaUrl(null)];

  return (
    <div className="product-gallery">
      <div className="product-gallery-main">
        {images.map((src, index) => (
          <a
            key={src}
            href={src}
            data-rel={`lightcase:product-${product.code}`}
            className="product-gallery-link"
            hidden={index !== activeImage}
            aria-label={`View full-size image ${index + 1}`}
          >
            <Image src={src} alt={`${product.name || product.code} — ${index + 1}`} width={1000} height={1000} unoptimized className="product-gallery-image" />
          </a>
        ))}
      </div>
      {images.length > 1 && (
        <div className="product-gallery-thumbnails" role="group" aria-label="Product images">
          {images.map((src, index) => (
            <button key={src} type="button" aria-label={`Show image ${index + 1}`} aria-pressed={index === activeImage} onClick={() => setActiveImage(index)}>
              <Image src={src} alt="" width={72} height={72} unoptimized />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
