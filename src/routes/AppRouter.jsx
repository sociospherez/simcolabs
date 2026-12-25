import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import PageShell from "../components/layout/PageShell";
import Home from "../pages/Home";
import Showcase from "../pages/Showcase";
import Research from "../pages/Research";
import About from "../pages/About";
import Contact from "../pages/Contact";
import ProjectDetail from "../pages/ProjectDetail";
import LabInterface from "../pages/LabInterface";
import TransformationBrief from "../pages/TransformationBrief";
import RouteInsuranceConcept from "../pages/RouteInsuranceConcept";
import CivicElectionDashboard from "../pages/CivicElectionDashboard";
const SendGuardPage = lazy(() => import("../components/Projects/send-guard/SendGuardPage"));

export default function AppRouter() {
  return (
    <PageShell>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/showcase" element={<Showcase />} />
        <Route path="/research" element={<Research />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/lab-interface" element={<LabInterface />} />
        <Route path="/projects/:slug" element={<ProjectDetail />} />
        <Route path="/send-guard/provision-explorer" element={<Suspense fallback={<p className="px-6 py-32" role="status">Loading provision directory…</p>}><SendGuardPage /></Suspense>} />
        <Route path="/transformation-brief" element={<TransformationBrief />} />
        <Route path="/route-insurance" element={<RouteInsuranceConcept />} />
        <Route path="/civic-election-dashboard" element={<CivicElectionDashboard />} />

      </Routes>
    </PageShell>
  );
}
