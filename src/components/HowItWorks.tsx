import {
  RiSmartphoneLine,
  RiCameraLine,
  RiSparkling2Line,
  RiWallet3Line,
} from "@remixicon/react";
import { Autoplay, Pagination } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";
import "swiper/css/pagination";

const steps = [
  {
    number: "01",
    Icon: RiSmartphoneLine,
    title: "Open the virtual game",
    text: "Go to the instant football virtual game.",
  },
  {
    number: "02",
    Icon: RiCameraLine,
    title: "Take a screenshot",
    text: "Capture the match details from your phone.",
  },
  {
    number: "03",
    Icon: RiSparkling2Line,
    title: "AI predicts it",
    text: "The system analyses the match details and makes a prediction.",
  },
  {
    number: "04",
    Icon: RiWallet3Line,
    title: "Review your results",
    text: "Check the outcome and see how your predictions did.",
  },
];

export default function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-28 border-t border-transparent">
      <div className="section-wrap py-16 sm:py-20 lg:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold tracking-[0.2em] text-green">
            HOW IT WORKS
          </p>
          <h2 className="wide mt-4 text-4xl font-extrabold tracking-[-0.04em] sm:text-5xl">
            Four steps. That’s it.
          </h2>
        </div>

        <Swiper
          className="how-works-swiper mt-12 pb-12!"
          modules={[Autoplay, Pagination]}
          slidesPerView={1}
          spaceBetween={16}
          loop
          autoplay={{
            delay: 3500,
            disableOnInteraction: false,
            pauseOnMouseEnter: true,
          }}
          pagination={{ clickable: true }}
          breakpoints={{
            640: { slidesPerView: 2, spaceBetween: 18 },
            1280: { slidesPerView: 4, spaceBetween: 20 },
          }}
        >
          {steps.map(({ number, Icon, title, text }) => (
            <SwiperSlide key={number} className="h-auto!">
              <article className="mx-auto h-full w-full max-w-sm rounded-2xl border border-line bg-surface p-6 transition-colors hover:border-green/45 sm:max-w-none">
                <div className="flex items-start justify-between">
                  <Icon
                    size={28}
                    className="text-red"
                    aria-hidden="true"
                  />
                  <span className="wide text-5xl font-extrabold leading-none tracking-tight text-red/20">
                    {number}
                  </span>
                </div>

                <p className="mt-7 text-xs font-semibold tracking-[0.14em] text-muted">
                  STEP {number}
                </p>
                <h3 className="mt-3 text-lg font-extrabold tracking-tight">
                  {title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-muted">{text}</p>
              </article>
            </SwiperSlide>
          ))}
        </Swiper>
      </div>
    </section>
  );
}