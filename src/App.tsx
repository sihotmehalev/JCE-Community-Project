//Lib
import { BrowserRouter, Routes } from "react-router";
import { renderRoutes, ROUTES } from "./routes";
//Context
import AuthProvider from "./context/auth/AuthProvider";
//Components
import Layout from "./components/layout/Layout";

export default function App() {
  const routes = renderRoutes(ROUTES);

  return (
    <BrowserRouter>
      <AuthProvider>
        <Layout>
          <Routes>{routes}</Routes>
        </Layout>
      </AuthProvider>
    </BrowserRouter>
  );
}
