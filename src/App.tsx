import { BrowserRouter, Route, Routes } from "react-router-dom";
import { MQTTProvider } from "./context/MQTTContext";
import Home from "./pages/Home";
import DevicePage from "./pages/DevicePage";

export default function App() {
  return (
    <MQTTProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/device/:deviceId" element={<DevicePage />} />
        </Routes>
      </BrowserRouter>
    </MQTTProvider>
  );
}