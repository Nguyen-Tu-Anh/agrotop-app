"use client";
import { useEffect, useState } from 'react';
import { getActiveCategory, setActiveCategory } from '@/store/globalState';

const companies = [
  { value: 0, name: 'ALL' }, { value: 1, name: 'AGROTOP' },
  { value: 2, name: 'BAC' }, { value: 3, name: 'KUSURI' },
  { value: 4, name: 'VINPEST' }, { value: 5, name: 'BAC A&E' },
];

export default function ShopShortSelect({ setArrangeInput }) {
  const [selected, setSelected] = useState(0);
  useEffect(() => {
    const update = value => {
      const id = Number(value);
      if (!companies.some(company => company.value === id)) return;
      setSelected(id);
      setArrangeInput?.(id);
    };
    update(getActiveCategory());
    const handleChange = event => update(event.detail);
    window.addEventListener('categoryChanged', handleChange);
    return () => window.removeEventListener('categoryChanged', handleChange);
  }, [setArrangeInput]);
  return (
    <select className="company-filter-select" aria-label="Filter by company" value={selected} onChange={event => {
      const id = Number(event.target.value);
      setSelected(id);
      setArrangeInput?.(id);
      setActiveCategory(id);
    }}>
      {companies.map(company => <option key={company.value} value={company.value}>{company.name}</option>)}
    </select>
  );
}
