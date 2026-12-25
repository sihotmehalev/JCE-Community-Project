//Lib
import { Suspense } from "react";
import { BrowserRouter, Routes } from "react-router";
import { renderRoutes, ROUTES } from "./routes";
//Context
import AuthProvider from "./context/auth/AuthProvider";
//Components
import Layout from "./components/layout/Layout";
import ScrollToTop from "./components/layout/ScrollToTop";
import LoadingSpinner from "./components/ui/LoadingSpinner";

export default function App() {
  const routes = renderRoutes(ROUTES);

  return (
    <BrowserRouter>
      <ScrollToTop />
      <AuthProvider>
        <Layout>
          <Suspense fallback={<LoadingSpinner />}>
            <Routes>{routes}</Routes>
          </Suspense>
        </Layout>
      </AuthProvider>
    </BrowserRouter>
  );
}
