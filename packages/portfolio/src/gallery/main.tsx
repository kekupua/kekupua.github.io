import { createRoot } from "react-dom/client";
import { registerPortfolioPwa } from "../pwa/register";
import { Gallery } from "./Gallery";
import "./gallery.css";

createRoot(document.getElementById("root")!).render(<Gallery />);
void registerPortfolioPwa();
