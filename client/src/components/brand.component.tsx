import { Link } from "react-router-dom";
import sunNewWhite from "../assets/icons/sunnewW.svg";

const Brand = ({ light = false }: { light?: boolean }) => (
  <Link
    to="/"
    aria-label="Sunsowt Entertainment home"
    className="inline-flex shrink-0 items-center"
  >
    <img
      src={sunNewWhite}
      alt="Sunsowt"
      width={150}
      height={31}
      className={`h-auto w-[132px] sm:w-[150px] ${light ? "" : "brand-wordmark-dark"}`}
    />
  </Link>
);
export default Brand;
