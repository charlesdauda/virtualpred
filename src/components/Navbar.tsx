import logo from "../assets/virtualpredlogo.png";

const links = [
  { label: "How it works", href: "#how" },
  { label: "Leaderboard", href: "#leaderboard" },
  { label: "Contact", href: "#contact" },
];

export default function Navbar() {
  return (
    <header className="border-b border-transparent bg-bg/90 backdrop-blur-xl">
      <nav
        aria-label="Main navigation"
        className="section-wrap flex min-h-19 items-center justify-between gap-5"
      >
        <a href="#" aria-label="VirtualPred home" className="shrink-0">
          <img
            src={logo}
            alt="VirtualPred"
            className="h-9 w-auto sm:h-11"
          />
        </a>

        <ul className="hidden items-center gap-8 text-sm font-medium text-muted md:flex">
          {links.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                className="transition-colors hover:text-text"
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <a
            href="/signin"
            className="rounded-full px-3 py-2 text-sm font-semibold text-text transition hover:bg-white/5 sm:px-5"
          >
            Sign in
          </a>
          <a
            href="/signup"
            className="rounded-full bg-red px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-red/15 transition hover:-translate-y-0.5 hover:brightness-110 sm:px-5"
          >
            Sign up
          </a>
        </div>
      </nav>
    </header>
  );
}