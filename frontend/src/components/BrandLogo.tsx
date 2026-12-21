import logo from '../assets/logo_shibust.jpeg';

export default function BrandLogo({
  className = '',
}: {
  className?: string;
}) {
  return (
    <img
      className={`brand-logo-image ${className}`.trim()}
      src={logo}
      alt="SHIBUST crest"
    />
  );
}
