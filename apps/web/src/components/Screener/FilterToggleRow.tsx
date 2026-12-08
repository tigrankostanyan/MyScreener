'use client';

import React from 'react';
import { Checkbox } from '@/components/ui/Checkbox';

interface FilterToggleRowProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export const FilterToggleRow: React.FC<FilterToggleRowProps> = ({ label, checked, onChange }) => {
  return (
      <Checkbox
        checked={checked}
        onChange={onChange}
        label={label}
      />
  );
};
