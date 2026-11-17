import Footer from '../../../shared/components/Footer';
import { Box } from '@mui/material';

import PageHeader from './components/PageHeader';

import HeroSection from './sections/HeroSection';
import ControlSection from './sections/ControlSection';
import MethodologySection from './sections/MethodologySection';
import AboutSection from './sections/AboutSection';

const LandingPage = () => {
  return (
    <Box component="main">
      <PageHeader />

      <HeroSection />

      <ControlSection />

      <MethodologySection />

      <AboutSection />

      <Footer />
    </Box>
  );
};

export default LandingPage;