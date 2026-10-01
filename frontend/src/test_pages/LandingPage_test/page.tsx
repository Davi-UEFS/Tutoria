import { Box } from '@mui/material';
import PageHeader from '../../pages/LandingPage/components/PageHeader';
import HeroSection from '../../pages/LandingPage/sections/HeroSection';
import ControlSection from '../../pages/LandingPage/sections/ControlSection';
import MethodologySection from '../../pages/LandingPage/sections/MethodologySection';
import AboutSection from '../../pages/LandingPage/sections/AboutSection';

const LandingPage = () => {
  return (
    <Box component="main">
      <PageHeader />
      <HeroSection />
      <ControlSection />
      <MethodologySection />
      <AboutSection />
    </Box>
  );
};

export default LandingPage;