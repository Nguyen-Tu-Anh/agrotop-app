"use client";
import About5 from "@/components/sections/about/About5";
import Blogs2 from "@/components/sections/blogs/Blogs2";
import CallToAction1 from "@/components/sections/call-to-action/CallToAction1";
import Faq2 from "@/components/sections/faq/Faq2";
import Features4 from "@/components/sections/features/Features4";
import HeroPrimary from "@/components/sections/hero-banners/HeroPrimary";
import Services4 from "@/components/sections/services/Services4";
import Team1 from "@/components/sections/team/Team1";
import Testimonials3 from "@/components/sections/testimonils/Testimonials3";
import Adress from "@/components/sections/address/Adress";
import { get } from "@/services/service";
import { useState, useEffect } from "react";
import Link from "next/link";

const AboutMain = () => {
  const [team2, setTeam2] = useState([]);
  const [selectedCompany, setSelectedCompany] = useState(null);

  const fetchData = async () => {
    try {
      const data = await get("/companies/list");
      if (Array.isArray(data)) {
        setTeam2(data);
        if (data.length > 0) {
          setSelectedCompany(data[0]);
        }
      } else {
        setTeam2([]);
        setSelectedCompany(null);
      }
    } catch (error) {
      console.error("Error fetching companies:", error);
      setTeam2([]);
      setSelectedCompany(null);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  return (
    <main className="about-page">
      <div className="container">
        <nav className="content-page-breadcrumb" aria-label="Breadcrumb"><Link href="/">Trang chủ</Link><span aria-hidden="true">/</span><span>Giới thiệu</span></nav>
        <div className="content-page-heading"><span className="content-page-eyebrow">AGROTOP</span><h1>Giới thiệu AGROTOP</h1></div>
      </div>
      {/* <HeroPrimary title="About Us" text="About Us" bg="/img/bg/5.jpg"/> */}
      <About5 pt={"pt-0"} team2={team2} setSelectedCompany={setSelectedCompany} />
      {/* <Services4 /> */}
      <Team1 team2={team2} selectedCompany={selectedCompany} setSelectedCompany={setSelectedCompany} />
    </main>
  );
};

export default AboutMain;
