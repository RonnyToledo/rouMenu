"use client";

import React from "react";
import HeroSelector from "@/components/catalogo_UI/home/HeroSelector";
import Products from "./ProductUI/Products";
import { CategoryStories } from "./ProductUI/CategoryStories";
import { CatalogFooter } from "@/components/catalogo_UI/General/Footer";
import TestimonialCarouselDemo from "@/components/catalogo_UI/home/Testimonial";
import BlogCarousel from "./BlogCarousel";
import BusinessInfo from "./BussinessInfo";
import { MyContext } from "@/context/MyContext";

export default function HomeContent() {
  const { store } = React.useContext(MyContext);
  console.log("🚀 ~ file: HomeContent.tsx:17 ~ HomeContent ~ store:", store);
  return (
    <main>
      {/* Hero + categorías: se colapsan cuando hay resultados activos */}
      <div className="transition-[max-height,opacity] duration-300 ease-out overflow-hidden">
        <HeroSelector />
        {store.edit.view_news ? <CategoryStories /> : null}
      </div>

      <Products />
      {store.blogs && store.blogs.length > 0 ? (
        <BlogCarousel />
      ) : (
        <TestimonialCarouselDemo />
      )}
      <BusinessInfo />
      <CatalogFooter />
    </main>
  );
}
