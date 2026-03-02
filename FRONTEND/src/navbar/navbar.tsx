// src/navbar/navbar.tsx
import { Link, useLocation } from "react-router-dom";

const Navbar = () => {
  const { pathname } = useLocation();

  const linkClasses = (path: string) =>
    `px-4 py-2 rounded-md text-xl font-medium transition-colors  ${
      pathname === path
        ? "bg-green-300 text-white  "
        : "text-green-300 hover:text-green-800 hover:bg-green-100"
    }`;

  return (
    <header className="w-full border-b border-border bg-background shadow-sm sticky top-0 z-50">
      <div className="container mx-auto flex items-center justify-between h-16 px-4">
   {/* <h1 className="text-lg font-bold bg-gradient-to-r from-green-500 to-emerald-500 text-transparent bg-clip-text flex items-center gap-2"> */}
    {/* <span className="text-green-700 select-none">🌾</span> symbole en couleur fixe
    <span>FarmManager</span> */}
  {/* </h1>  */}
  <img src="/logo.png"  alt="Logo FarmManager" className=" w-30 select-none" /> 


    <nav className="space-x-5">
      <Link to="/dashboard" className={linkClasses("/dashboard")}>
        Dashboard
      </Link>
      <Link to="/parcelle" className={linkClasses("/parcelle")}>
        Parcelle
      </Link>
      <Link to="/login" className={linkClasses("/login")}>
        Connexion
      </Link>
    </nav>
      </div>
    </header>
  );
};

export default Navbar;

