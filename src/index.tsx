import App from "./App";
import React, {StrictMode} from "react";
import ReactDOM from "react-dom/client";
import "./style.css";

const root = ReactDOM.createRoot(document.getElementById("app"));
root.render(<StrictMode><App /></StrictMode>);
