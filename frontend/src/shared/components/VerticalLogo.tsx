import vertical_logo from '../../assets/vertical_logo.svg';

type LogoProps = {
  width?: number | string;
  height?: number | string;
  className?: string;
};

export default function VerticalLogo({
  height = 53,
  width = 247,
  className = '',
}: LogoProps) {
  return (
    <img
      src={vertical_logo}
      alt="Tutoria Logo Vertical"
      width={width}
      height={height}
      className={`tutoria-logo ${className}`.trim()}
      loading="eager"
      style={{
        display: 'block',
        objectFit: 'contain',
      }}
    />
  );
}
