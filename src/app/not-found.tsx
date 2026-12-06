import Link from "next/link";
export default function NotFound() { return <div className="card mx-auto max-w-md p-6 text-center"><h1 className="text-4xl">Nothing here</h1><p className="mt-2 font-semibold">That page does not exist.</p><Link href="/" className="btn btn-primary mt-4">Back home</Link></div>; }
