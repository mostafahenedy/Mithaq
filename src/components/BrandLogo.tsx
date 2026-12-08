import React, { useState } from 'react';

interface BrandLogoProps {
  className?: string;
  alt?: string;
}

export const MITHAQ_LOGO_SRC = '/assets/aistudio/____________________________1__514d4079.png';
export const MITHAQ_POSTER_SRC = '/assets/aistudio/___________________________d06fc604.png';

export const BrandLogo: React.FC<BrandLogoProps> = ({
  className = 'w-11 h-11 rounded-2xl',
  alt = 'شعار منصة ميثاق'
}) => {
  const [imgError, setImgError] = useState(false);

  if (imgError) {
    return (
      <div
        className={`${className} bg-[#0A4241] text-[#C89B3C] font-black text-xl flex items-center justify-center border border-[#C89B3C]/40 shadow-md shrink-0`}
      >
        م
      </div>
    );
  }

  return (
    <img
      src={MITHAQ_LOGO_SRC}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setImgError(true)}
      className={`${className} object-cover border border-[#C89B3C]/40 shadow-md bg-[#0A4241] shrink-0`}
    />
  );
};
