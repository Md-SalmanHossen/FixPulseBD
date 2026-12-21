import { Link } from "react-router";
import { Button } from "@/components/ui";

export default function NotFound({ inApp = false }: { inApp?: boolean }) {
  return (
    <div className={inApp ? "py-24" : "grid min-h-dvh place-items-center px-6"}>
      <div className="max-w-md">
        <p className="font-cond tnum text-[96px] leading-none font-black text-line">404</p>
        <h1 className="mt-2 font-cond text-[36px] leading-tight font-extrabold">This page doesn't exist</h1>
        <p className="mt-2 text-muted">The link may be old, or the address has a typo.</p>
        <Link to={inApp ? "/app" : "/"} className="mt-6 inline-block">
          <Button>{inApp ? "Go to dashboard" : "Go to home page"}</Button>
        </Link>
      </div>
    </div>
  );
}
