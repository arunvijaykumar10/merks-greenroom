import React from 'react';

export const chipProps = { size: 'small', variant: 'soft' };

export const FiltersBlock = ({ children, isShow, label }: any) => {
  if (!isShow) return null;
  return (
    <div>
      <span>{label}</span>
      {children}
    </div>
  );
};

export const FiltersResult = ({ children, onReset, totalResults }: any) => {
  if (!children) return null;
  return (
    <div>
      <div>
        <strong>{totalResults}</strong>
        <span> results found</span>
      </div>
      <div>
        {children}
        <button onClick={onReset}>Clear</button>
      </div>
    </div>
  );
};
