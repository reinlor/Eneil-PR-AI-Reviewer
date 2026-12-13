import { BrowserRouter, Routes, Route } from "react-router";
import Navbar from "../components/layout/Navbar";

function App() {

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navbar />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
