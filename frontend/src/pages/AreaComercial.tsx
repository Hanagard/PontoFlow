import AppShell from "@/components/layout/AppShell";
import DocViewer from "@/components/negocio/DocViewer";
import FormularioOrcamento from "@/components/negocio/FormularioOrcamento";
import { COMERCIAL_SLUGS, docsFor } from "@/data/negocio";

const DOCS = docsFor(COMERCIAL_SLUGS);

export default function AreaComercial() {
  return <AppShell title="Área comercial" subtitle="Materiais de vendas, preços, propostas e regras comerciais do PontoFlow.">
    <DocViewer docs={DOCS} emptyLabel="Nenhum documento encontrado." tool={{ title: "Formulário de orçamento", content: <FormularioOrcamento /> }} />
  </AppShell>;
}
