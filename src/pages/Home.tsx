import Ticker from "../components/Ticker";
import Navbar from "../components/Navbar";
import Hero from "../components/Hero";
import HowItWorks from "../components/HowItWorks";
import Leaderboard from "../components/Leaderboard";
import CallToAction from "../components/CallToAction";
import Footer from "../components/Footer";

export default function Home() {
  return (
    <>
      <div className="sticky top-0 z-50">
        <Ticker />
        <Navbar />
      </div>
      <main>
        <Hero />
        <HowItWorks />
        <Leaderboard />
        <CallToAction />
      </main>
      <Footer />
    </>
  );
}
