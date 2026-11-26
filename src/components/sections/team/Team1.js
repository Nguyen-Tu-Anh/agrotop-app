"use client";
import TeamCardPrimary from "@/components/shared/cards/TeamCardPrimary";
import getTeamMembers from "@/libs/getTeamMembers";
import React from "react";
import Adress from "../address/Adress";

const Team1 = ({ team2, selectedCompany, setSelectedCompany }) => {
  const team = getTeamMembers()?.filter(({ id }) => id < 5);


  return (
    <>
      <div className="ltn__team-area about-companies-section">
        <div className="container">
          <div className="row">
            <div className="col-lg-12">
              <div className="section-title-area ltn__section-title-2 text-center">
                <h1 className="section-title ">Our Group</h1>
              </div>
            </div>
          </div>
          <div className="company-cards-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {team2?.slice(1).map((teamSingle, idx) => (
              <div
                key={teamSingle.id}
                className="col-span-1"
              >
                <TeamCardPrimary
                  teamSingle={teamSingle}
                  setSelectedCompany={setSelectedCompany}
                  isSelected={selectedCompany?.id === teamSingle.id}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
      <div id="address-section">
        <Adress key={selectedCompany?.id} company={selectedCompany} />
      </div>
    </>
  );
};

export default Team1;
