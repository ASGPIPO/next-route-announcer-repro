import Link from "next/link";

export const metadata = { title: "Page A" };

export default function Page() {
  return (
    <div>
      <h2>Page A</h2>
      <p>
        <Link href="/b">Go to Page B</Link> <Link href="/c">Go to Page C</Link>
      </p>
    </div>
  );
}
