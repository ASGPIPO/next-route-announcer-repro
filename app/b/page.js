import Link from "next/link";

// Static metadata: the destination head is available in the navigation response.
export const metadata = { title: "Page B" };

export default function Page() {
  return (
    <div>
      <h2>Page B</h2>
      <p>
        <Link href="/a">Go to Page A</Link>
      </p>
    </div>
  );
}
