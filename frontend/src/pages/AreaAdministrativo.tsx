import AppShell from "@/components/layout/AppShell";
import DocViewer from "@/components/negocio/DocViewer";
import FormularioOrcamento from "@/components/negocio/FormularioOrcamento";
import { ADMINISTRATIVO_SLUGS, docsFor } from "@/data/negocio";

const DOCS = docsFor(ADMINISTRATIVO_SLUGS);

export default function AreaAdministrativo() {
  return <AppShell title="Área administrativa" subtitle="Contratos, cobrança, implantação, suporte e documentos legais do PontoFlow.">
    <DocViewer docs={DOCS} emptyLabel="Nenhum documento encontrado." tool={{ title: "Formulário de orçamento", content: <FormularioOrcamento /> }} />
  </AppShell>;
}
