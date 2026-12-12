import CommunitySection from "../components/home/CommunitySection";
import FeatureSection from "../components/home/FeatureSection";
import HeroSection from "../components/home/HeroSection";
import HowItWorksSection from "../components/home/HowItWorksSection";
import WhyChooseUsSection from "../components/home/WhyChooseUsSection";
import EventSlider from "../components/events/EventSlider";
import MotionProvider from "../components/ui/MotionProvider";
import NavigationAlert from "../components/ui/NavigationAlert";

import { useScrollToTop } from "../hooks/useScrollToTop";

// No state here: the alert and the slider own theirs, so the static sections render once.
export default function HomePage() {
  useScrollToTop();

  return (
    <MotionProvider>
      <div className="bg-white/80 backdrop-blur-sm rounded-lg shadow-2xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8 lg:py-8 max-w-screen-xl">
        <HeroSection />
        <FeatureSection />
        <HowItWorksSection />
        <WhyChooseUsSection />
        <CommunitySection />
        <div className="mt-24 sm:mt-32">
          <EventSlider />
        </div>
        <NavigationAlert />
      </div>
    </MotionProvider>
  );
}
