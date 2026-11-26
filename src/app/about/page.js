import AboutMain from "@/components/layout/main/AboutMain";
import PageWrapper from "@/components/shared/wrappers/PageWrapper";
import React from "react";

const About = () => {
  return (
    <PageWrapper
      isNavbarAppointmentBtn={true}
      footerBg={"dark"}
      isNotTransparent={true}
    >
      <div className="bg-gradient-to-b from-[#fafbf7] to-[#fcfdf9]">
        <AboutMain />
      </div>
    </PageWrapper>
  );
};

export default About;
