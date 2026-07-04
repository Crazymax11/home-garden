import { useState } from 'react';

interface PlantImageProps {
  alt: string;
  className?: string;
  fallbackLetter?: string;
  src?: string;
}

export function PlantImage({ alt, className, fallbackLetter, src }: PlantImageProps) {
  const [failed, setFailed] = useState(false);
  const letter = (fallbackLetter ?? alt).trim().slice(0, 1).toUpperCase();

  if (!src || failed) {
    return (
      <div aria-label={alt} className={className ? `${className} plant-image-fallback` : 'plant-image-fallback'}>
        {letter}
      </div>
    );
  }

  return (
    <img
      alt={alt}
      className={className}
      referrerPolicy="no-referrer"
      src={src}
      onError={() => setFailed(true)}
    />
  );
}
