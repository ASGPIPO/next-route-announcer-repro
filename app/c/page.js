import Link from "next/link";

// Async metadata on a dynamic route: the title is not ready when the
// navigation commits and streams in ~400 ms later.
export const dynamic = "force-dynamic";

export async function generateMetadata() {
  await new Promise((resolve) => setTimeout(resolve, 400));
  return { title: "Page C" };
}

export default function Page() {
  return (
    <div>
      <h2>Page C</h2>
      <p>
        <Link href="/a">Go to Page A</Link>
      </p>
    </div>
  );
}
