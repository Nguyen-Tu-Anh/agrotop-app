import { scrollBehavior } from '@/libs/scrollBehavior';
import { mediaUrl } from '@/libs/mediaUrl';
import Image from 'next/image';

const TeamCardPrimary = ({ teamSingle, setSelectedCompany, isSelected }) => {
  const handleCompanySelect = () => {
    setSelectedCompany?.(teamSingle);
    requestAnimationFrame(() => {
      const section = document.getElementById('address-section');
      if (!section) return;
      const header = document.querySelector('.site-header-bar');
      const offset = header?.getBoundingClientRect().height || 0;
      window.scrollTo({ top: Math.max(0, section.getBoundingClientRect().top + window.scrollY - offset - 24), behavior: scrollBehavior() });
    });
  };
  const CardTag = setSelectedCompany ? 'button' : 'div';
  return (
    <CardTag type={setSelectedCompany ? 'button' : undefined} className={`ltn__team-item1 company-card ${isSelected ? 'active' : ''}`} aria-pressed={setSelectedCompany ? Boolean(isSelected) : undefined} onClick={handleCompanySelect}>
      <span className="team-img">
        <Image src={mediaUrl(teamSingle.images?.[0]?.path)} alt={teamSingle.name || 'Company logo'} width={400} height={400} sizes="(max-width: 575px) 100vw, (max-width: 991px) 50vw, 33vw" />
      </span>
      <span className="team-info"><span>{teamSingle.name}</span></span>
    </CardTag>
  );
};

export default TeamCardPrimary;
