"use client";
import Home2Main from "@/components/layout/main/Home2Main";
import PageWrapper from "@/components/shared/wrappers/PageWrapper";
import ShopMain from "@/components/layout/main/ShopMain";
import React from "react";

const Home2 = () => {
  return (
    <PageWrapper
      isNotHeaderTop={true}
      isNavbarAppointmentBtn={true}
      footerBg={"dark"}
      isNotTransparent={true}
    >
      {/* <Home2Main /> */}
      <ShopMain isSidebar="left" title={"Shop Left Sidebar"} />
    </PageWrapper>
  );
};

export default Home2;
