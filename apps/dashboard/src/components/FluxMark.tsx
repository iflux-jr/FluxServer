import mark from "../assets/flux-mark.png";

export function FluxMark() {
  return (
    <span className="flux-mark inline-flex items-center gap-2 text-xl font-bold">
      <img src={mark} alt="" width="29" height="29" />
      FluxOS
    </span>
  );
}
