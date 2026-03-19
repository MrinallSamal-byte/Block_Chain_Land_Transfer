import Link from "next/link";

export default function MobileNav() {
  return (
    <nav className="mobile-nav">
      <Link href="/">Home</Link>
      <Link href="/register">Register</Link>
      <Link href="/transfer">Transfer</Link>
      <Link href="/explorer">Explorer</Link>
    </nav>
  );
}
