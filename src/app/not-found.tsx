import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-sm py-24 text-center">
      <div className="text-5xl">🧺</div>
      <h1 className="mt-3 text-xl font-bold">Page not found</h1>
      <Link href="/" className="btn btn-primary mt-5">
        Go to shop
      </Link>
    </div>
  );
}
