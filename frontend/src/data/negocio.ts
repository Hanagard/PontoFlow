// Documentos internos do PontoFlow (docs/negocio) carregados como texto pelo Vite (?raw).
import tabelaComercial from "../../../docs/negocio/comum/tabela-comercial.md?raw";
import matrizFuncionalidades from "../../../docs/negocio/comum/matriz-funcionalidades.md?raw";
import descricaoPlanos from "../../../docs/negocio/comum/descricao-planos.md?raw";
import regrasComerciais from "../../../docs/negocio/comum/regras-comerciais.md?raw";
import politicaSuporte from "../../../docs/negocio/comum/politica-de-suporte.md?raw";
import termosDeUso from "../../../docs/negocio/comum/termos-de-uso.md?raw";
import politicaPrivacidade from "../../../docs/negocio/comum/politica-de-privacidade.md?raw";
import contratoLicenciamento from "../../../docs/negocio/comum/contrato-de-licenciamento.md?raw";
import guiaDeVendas from "../../../docs/negocio/comercial/guia-de-vendas.md?raw";
import tabelaPrecosCalculo from "../../../docs/negocio/comercial/tabela-precos-calculo.md?raw";
import faq from "../../../docs/negocio/comercial/faq.md?raw";
import oQueConstaNaProposta from "../../../docs/negocio/comercial/o-que-consta-na-proposta.md?raw";
import modelosPropostaMensagem from "../../../docs/negocio/comercial/modelos-proposta-e-mensagem.md?raw";
import fluxoDescontoExcecoes from "../../../docs/negocio/comercial/fluxo-desconto-excecoes.md?raw";
import camposContratoProposta from "../../../docs/negocio/administrativo/campos-contrato-proposta.md?raw";
import checklistImplantacao from "../../../docs/negocio/administrativo/checklist-implantacao.md?raw";
import controleClientesContratos from "../../../docs/negocio/administrativo/controle-clientes-contratos.md?raw";
import controleOrcamentos from "../../../docs/negocio/administrativo/controle-orcamentos.md?raw";
import dadosCadastraisFiscais from "../../../docs/negocio/administrativo/dados-cadastrais-fiscais.md?raw";
import procedimentoCobranca from "../../../docs/negocio/administrativo/procedimento-cobranca.md?raw";
import procedimentoSuporte from "../../../docs/negocio/administrativo/procedimento-suporte.md?raw";

export interface NegocioDoc {
  slug: string;
  title: string;
  group: "Comuns" | "Comercial" | "Administrativo";
  content: string;
}

export const NEGOCIO_DOCS: NegocioDoc[] = [
  { slug: "tabela-comercial", title: "Tabela comercial", group: "Comuns", content: tabelaComercial },
  { slug: "matriz-funcionalidades", title: "Matriz de funcionalidades por plano", group: "Comuns", content: matrizFuncionalidades },
  { slug: "descricao-planos", title: "Descrição padrão dos planos", group: "Comuns", content: descricaoPlanos },
  { slug: "regras-comerciais", title: "Regras comerciais gerais", group: "Comuns", content: regrasComerciais },
  { slug: "politica-de-suporte", title: "Política de suporte", group: "Comuns", content: politicaSuporte },
  { slug: "termos-de-uso", title: "Termos de uso", group: "Comuns", content: termosDeUso },
  { slug: "politica-de-privacidade", title: "Política de privacidade", group: "Comuns", content: politicaPrivacidade },
  { slug: "contrato-de-licenciamento", title: "Contrato de licenciamento de uso", group: "Comuns", content: contratoLicenciamento },
  { slug: "guia-de-vendas", title: "Guia de vendas", group: "Comercial", content: guiaDeVendas },
  { slug: "tabela-precos-calculo", title: "Tabela de preços e cálculo", group: "Comercial", content: tabelaPrecosCalculo },
  { slug: "faq", title: "Perguntas frequentes (FAQ)", group: "Comercial", content: faq },
  { slug: "o-que-consta-na-proposta", title: "O que deve constar na proposta", group: "Comercial", content: oQueConstaNaProposta },
  { slug: "modelos-proposta-e-mensagem", title: "Modelos de proposta e primeiro contato", group: "Comercial", content: modelosPropostaMensagem },
  { slug: "fluxo-desconto-excecoes", title: "Fluxo de desconto e exceções", group: "Comercial", content: fluxoDescontoExcecoes },
  { slug: "campos-contrato-proposta", title: "Campos obrigatórios de contrato e proposta", group: "Administrativo", content: camposContratoProposta },
  { slug: "checklist-implantacao", title: "Checklist de implantação", group: "Administrativo", content: checklistImplantacao },
  { slug: "controle-clientes-contratos", title: "Controle de clientes e contratos", group: "Administrativo", content: controleClientesContratos },
  { slug: "controle-orcamentos", title: "Controle de orçamentos", group: "Administrativo", content: controleOrcamentos },
  { slug: "dados-cadastrais-fiscais", title: "Dados cadastrais, fiscais e de pagamento", group: "Administrativo", content: dadosCadastraisFiscais },
  { slug: "procedimento-cobranca", title: "Procedimento de cobrança", group: "Administrativo", content: procedimentoCobranca },
  { slug: "procedimento-suporte", title: "Procedimento de suporte", group: "Administrativo", content: procedimentoSuporte },
];

export const COMERCIAL_SLUGS = [
  ...["guia-de-vendas", "tabela-precos-calculo", "faq", "o-que-consta-na-proposta", "modelos-proposta-e-mensagem", "fluxo-desconto-excecoes"],
  ...["tabela-comercial", "matriz-funcionalidades", "descricao-planos", "regras-comerciais", "politica-de-suporte", "contrato-de-licenciamento"],
];

export const ADMINISTRATIVO_SLUGS = [
  ...["campos-contrato-proposta", "checklist-implantacao", "controle-clientes-contratos", "controle-orcamentos", "dados-cadastrais-fiscais", "procedimento-cobranca", "procedimento-suporte"],
  ...["tabela-comercial", "descricao-planos", "regras-comerciais", "politica-de-suporte", "termos-de-uso", "politica-de-privacidade", "contrato-de-licenciamento"],
];

export function docsFor(slugs: string[]): NegocioDoc[] {
  return slugs.map((slug) => NEGOCIO_DOCS.find((doc) => doc.slug === slug)).filter((doc): doc is NegocioDoc => !!doc);
}

export function slugFromHref(href: string): string | null {
  if (!href || href.startsWith("http") || href.startsWith("#")) return null;
  const file = href.split("/").pop() ?? "";
  return file.endsWith(".md") ? file.slice(0, -3) : null;
}
