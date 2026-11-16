import { Link } from "@tanstack/react-router";

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2.5">
      <span className="relative grid size-8 place-items-center rounded-lg bg-film">
        <span className="flex flex-col gap-[3px]">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className="block h-[3px] w-3.5 rounded-full bg-glow" />
          ))}
        </span>
      </span>
      <span className="font-display text-2xl leading-none">DataColumn</span>
    </Link>
  );
}
