import logo from "../assets/virtualpredlogo.png";

export default function Footer() {
  return (
    <footer id="contact" className="border-t border-transparent">
      <div className="section-wrap flex flex-col items-center gap-5 py-7 text-center lg:flex-row lg:justify-between lg:text-left">
        <a href="#" aria-label="VirtualPred home" className="w-fit">
          <img src={logo} alt="VirtualPred" className="h-8 w-auto" />
        </a>

        <p className="text-xs leading-5 text-muted">
          © {new Date().getFullYear()} VirtualPred. A free prediction game for
          football fans.
        </p>

        <a
          href="mailto:hello@virtualpred.com"
          className="text-sm font-semibold text-text transition hover:text-green"
        >
          Get in touch
        </a>
      </div>
    </footer>
  );
}