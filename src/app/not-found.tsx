import Link from "next/link";

export default function NotFound() {
  return (
    <div className="app">
      <main className="content content--gap16">
        <div className="spacer" />
        <p className="t-xl">404</p>
        <h1 className="t-big">Táto stránka neexistuje.</h1>
        <div className="spacer" />
        <Link className="btn btn--dark" href="/">Späť domov</Link>
      </main>
    </div>
  );
}
