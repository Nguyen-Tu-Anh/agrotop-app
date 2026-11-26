import React from "react";
import PageWrapper from "@/components/shared/wrappers/PageWrapper";
import NotFoundMain from "@/components/layout/main/NotFoundMain";

const Error = ({ title, pathName }) => {
  return (
    <PageWrapper
    isNavbarAppointmentBtn={true}
    footerBg={"dark"}
    isNotTransparent={true}
    >
      <NotFoundMain title={title} pathName={pathName} />
    </PageWrapper>
  );
};

export default Error;
