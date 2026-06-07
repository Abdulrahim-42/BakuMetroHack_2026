import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import App from "./App.jsx";
import HomePage from "./pages/HomePage.jsx";
import StatisticsPage from "./pages/StatisticsPage.jsx";
import Model3DPage from "./pages/Model3DPage.jsx";
import "./App.css";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/dashboard" element={<App />} />
        <Route path="/statistics" element={<StatisticsPage />} />
        <Route path="/2_5dmodel" element={<StatisticsPage />} />
        <Route path="/3dmodel" element={<Model3DPage />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>,
);
