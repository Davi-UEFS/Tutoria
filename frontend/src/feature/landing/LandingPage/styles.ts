import type { SxProps, Theme } from '@mui/material/styles';

// Estilos (sx) de toda a tela Home, centralizados aqui — os componentes ficam
// só com estrutura/lógica. Onde o estilo depende de props/estado (ex.: card
// destacado, tamanho da logo), viram funções que recebem esses valores.

// ---------------------------------------------------------------------------
// Compartilhados entre várias seções
// ---------------------------------------------------------------------------

export const sectionSpacing = {
  py: { xs: 6, md: 10 },
};

export const sectionHeadingSx: SxProps<Theme> = {
  fontWeight: 700,
};

export const primaryTextSx: SxProps<Theme> = { color: 'primary.main' };
export const secondaryTextSx: SxProps<Theme> = { color: 'secondary.main' };

export const pillOutlinedButtonSx: SxProps<Theme> = {
  borderRadius: 999,
  px: 3,
};

export const pillContainedButtonSx: SxProps<Theme> = {
  borderRadius: 999,
  px: 3,
  py: 1.1,
};

// ---------------------------------------------------------------------------
// PageHeader
// ---------------------------------------------------------------------------

export const headerAppBarSx: SxProps<Theme> = {
  backgroundColor: 'background.default',
  color: 'inherit',
  borderBottom: '1px solid',
  borderColor: 'grey.100',
};

export const headerToolbarSx: SxProps<Theme> = {
  justifyContent: 'space-between',
  px: { xs: 2, sm: 3, md: 6 },
  py: 1.5,
  minHeight: { xs: 56, md: 72 },
};

export const desktopOnlySx: SxProps<Theme> = {
  display: { xs: 'none', md: 'flex' },
};

export const mobileOnlySx: SxProps<Theme> = {
  display: { xs: 'flex', md: 'none' },
};

// ---------------------------------------------------------------------------
// Logo
// ---------------------------------------------------------------------------

export const logoMarkSx = (size: number): SxProps<Theme> => ({
  width: size,
  height: size,
  borderRadius: '30%',
  backgroundColor: 'primary.main',
  position: 'relative',
  overflow: 'hidden',
  flexShrink: 0,
});

export const logoAccentSx: SxProps<Theme> = {
  position: 'absolute',
  bottom: 0,
  left: 0,
  right: 0,
  height: '45%',
  backgroundColor: 'secondary.main',
};

export const logoWordmarkSx = (size: number): SxProps<Theme> => ({
  fontWeight: 700,
  fontSize: size * 0.5,
  lineHeight: 1,
  whiteSpace: 'nowrap',
});

// ---------------------------------------------------------------------------
// HeroSection
// ---------------------------------------------------------------------------

export const heroSectionSx: SxProps<Theme> = {
  backgroundColor: 'grey.50',
  scrollMarginTop: { xs: 56, md: 72 },
};

export const heroContainerSx: SxProps<Theme> = {
  py: { xs: 5, md: 10 },
};

export const heroTextStackSx: SxProps<Theme> = {
  textAlign: { xs: 'center', md: 'left' },
  alignItems: { xs: 'center', md: 'flex-start' },
  flex: 1,
};

export const heroTitleSx: SxProps<Theme> = {
  lineHeight: 1.25,
  fontSize: { xs: '1.9rem', sm: '2.3rem', md: '2.75rem' },
};

export const heroSubtitleSx: SxProps<Theme> = {
  color: 'text.secondary',
  maxWidth: 460,
};

export const heroIllustrationWrapperSx: SxProps<Theme> = {
  flex: 1,
  width: '100%',
};

export const heroIllustrationBoxSx: SxProps<Theme> = {
  width: '100%',
  aspectRatio: { xs: '1 / 1', md: '4 / 3' },
  borderRadius: 2,
  backgroundColor: 'grey.200',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  overflow: 'hidden',
};

export const heroIllustrationImgSx: SxProps<Theme> = {
  width: '100%',
  height: '100%',
  objectFit: 'cover',
};

export const heroPlaceholderIconSx: SxProps<Theme> = {
  fontSize: { xs: 40, md: 56 },
};

// ---------------------------------------------------------------------------
// ControlSection / FeatureCard
// ---------------------------------------------------------------------------

export const controlSectionSx: SxProps<Theme> = {
  ...sectionSpacing,
  backgroundColor: 'background.default',
  scrollMarginTop: { xs: 56, md: 72 },
};

export const controlHeadingWrapperSx: SxProps<Theme> = {
  textAlign: 'center',
  mb: { xs: 4, md: 6 },
};

export const controlSubheadingSx: SxProps<Theme> = {
  color: 'text.secondary',
  maxWidth: 560,
  display: { xs: 'none', md: 'block' },
};

export const featureCardSx = (isHighlight: boolean): SxProps<Theme> => ({
  height: '100%',
  p: { xs: 3, md: 3.5 },
  border: isHighlight ? 'none' : '1px solid',
  borderColor: 'grey.200',
  backgroundColor: isHighlight ? 'primary.main' : 'background.paper',
});

export const featureIconCircleSx = (isHighlight: boolean, iconBackgroundColor: string): SxProps<Theme> => ({
  width: 44,
  height: 44,
  borderRadius: '50%',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  backgroundColor: isHighlight ? 'rgba(255,255,255,0.16)' : iconBackgroundColor,
  color: '#fff',
  flexShrink: 0,
});

export const featureTitleSx = (isHighlight: boolean, titleColor: string): SxProps<Theme> => ({
  fontWeight: 700,
  color: isHighlight ? 'common.white' : titleColor,
});

export const featureDescriptionSx = (isHighlight: boolean): SxProps<Theme> => ({
  color: isHighlight ? 'rgba(255,255,255,0.85)' : 'text.secondary',
});

// ---------------------------------------------------------------------------
// MethodologySection / MethodologyDiagram
// ---------------------------------------------------------------------------

export const methodologySectionSx: SxProps<Theme> = {
  ...sectionSpacing,
  backgroundColor: 'background.default',
  scrollMarginTop: { xs: 56, md: 72 },
};

export const methodologyIntroSx: SxProps<Theme> = {
  textAlign: 'center',
};

export const methodologyDescriptionSx: SxProps<Theme> = {
  color: 'text.secondary',
  maxWidth: 640,
};

export const methodologyDiagramWrapperSx: SxProps<Theme> = {
  mt: { xs: 7, md: 9 },
  mb: { xs: 2, md: 4 },
};

export const diagramContainerSx: SxProps<Theme> = {
  position: 'relative',
  width: '100%',
  maxWidth: { xs: 320, sm: 420, md: 540 },
  mx: 'auto',
  aspectRatio: '1 / 1',
};

export const diagramLabelPositionSx = (
  leftPercent: number,
  topPercent: number,
  isRightSide: boolean,
): SxProps<Theme> => ({
  position: 'absolute',
  left: `${leftPercent}%`,
  top: `${topPercent}%`,
  transform: isRightSide ? 'translateY(-50%)' : 'translate(-100%, -50%)',
  width: { xs: 96, sm: 128, md: 156 },
  textAlign: isRightSide ? 'left' : 'right',
});

export const diagramLabelTitleSx = (color: string): SxProps<Theme> => ({
  fontWeight: 700,
  color,
  lineHeight: 1.25,
  fontSize: { xs: '0.63rem', sm: '0.72rem', md: '0.8rem' },
});

export const diagramLabelDescriptionSx: SxProps<Theme> = {
  color: 'text.secondary',
  lineHeight: 1.3,
  fontSize: { xs: '0.6rem', sm: '0.68rem', md: '0.75rem' },
  mt: 0.25,
};

// ---------------------------------------------------------------------------
// AboutSection
// ---------------------------------------------------------------------------

export const aboutSectionSx: SxProps<Theme> = {
  ...sectionSpacing,
  backgroundColor: 'background.default',
  scrollMarginTop: { xs: 56, md: 72 },
};

export const aboutHeadingSx: SxProps<Theme> = {
  fontWeight: 700,
  textAlign: 'center',
  mb: { xs: 4, md: 5 },
};

export const aboutBodySx: SxProps<Theme> = {
  color: 'text.secondary',
};

export const aboutHighlightWordSx: SxProps<Theme> = {
  color: 'text.primary',
  fontWeight: 700,
};

// ---------------------------------------------------------------------------
// NavDrawer
// ---------------------------------------------------------------------------

export const drawerContentSx: SxProps<Theme> = {
  width: 280,
  height: '100%',
  display: 'flex',
  flexDirection: 'column',
};

export const drawerHeaderSx: SxProps<Theme> = {
  px: 2,
  py: 2,
};

export const drawerActionsSx: SxProps<Theme> = {
  p: 2,
  display: { xs: 'flex', md: 'none' },
};

export const aboutLogoWrapperSx: SxProps<Theme> = { flexShrink: 0 };
export const heroPlaceholderStackSx: SxProps<Theme> = { color: 'grey.500' };
export const drawerNavListSx: SxProps<Theme> = { flex: 1 };