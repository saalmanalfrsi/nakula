import { Community } from "@/components/landing/Community";
import { Featured } from "@/components/landing/Featured";
import { Hero } from "@/components/landing/Hero";
import { HowToPlay } from "@/components/landing/HowToPlay";
import { IntroVeil } from "@/components/landing/IntroVeil";
import { ModesCarousel } from "@/components/landing/ModesCarousel";
import { WhyNakula } from "@/components/landing/WhyNakula";

export default function HomePage() {
  return (
    <>
      <IntroVeil />
      <Hero />
      <Featured />
      <ModesCarousel />
      <HowToPlay />
      <WhyNakula />
      <Community />
    </>
  );
}
