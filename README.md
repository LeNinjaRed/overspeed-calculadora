# OverSpeed Calculadora

Calculadora web criada para a mecânica **OverSpeed** em um servidor de **RP (GTA V)**, feita para agilizar o atendimento na oficina: em vez de fazer as contas na mão a cada serviço, o mecânico monta o orçamento na tela e já sai com o valor do cliente, o repasse e o lucro calculados.

## Telas do projeto

**Tabela de serviços e cálculo de tuning**

![Tabela de serviços e tuning da OverSpeed](docs/screenshots/calculadora.svg)

**Repasse e lucro, com medidores visuais**

![Repasse e lucro do Carlos com medidores](docs/screenshots/repasse.svg)

**Gerenciador de eventos da mecânica**

![Gerenciador de eventos](docs/screenshots/eventos.svg)

## O que ela faz

- **Tabela de serviços editável** — os preços da oficina podem ser ajustados direto na interface.
- **Cálculo de tuning** — soma as modificações do veículo e aplica a taxa de modificação.
- **Repasse e lucro** — separa automaticamente o valor do conserto, a taxa do Carlos e o lucro da mecânica, com um medidor (gauge) visual.
- **Histórico de cálculos** — salva os últimos 10 cálculos no navegador, com data/hora, total e lucro, e permite restaurar os valores com um clique.
- **Exportação** — gera um arquivo `.txt` com o detalhamento do cálculo, no formato `NF_DD-MM-YYYY_HH-MM-SS.txt`.
- **Gerenciador de eventos** — aba própria para cadastrar eventos da mecânica (encontro, corrida organizada, corrida ilegal ou personalizado), com nome, data, local no mapa, organizador e descrição, além de edição e exclusão.

Os dados de histórico e eventos ficam salvos no `localStorage` do navegador, sem precisar de banco de dados.

## Tecnologias

- [React](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- [Vite](https://vite.dev/) para build e desenvolvimento
- [Tailwind CSS](https://tailwindcss.com/) e componentes [Radix UI](https://www.radix-ui.com/)
- [Express](https://expressjs.com/) para servir a aplicação em produção
- Gerenciador de pacotes: [pnpm](https://pnpm.io/)

## Como rodar

Pré-requisitos: Node.js e pnpm instalados.

```bash
# instalar as dependências
pnpm install

# ambiente de desenvolvimento
pnpm dev

# build de produção
pnpm build

# rodar a versão de produção
pnpm start
```

## Autor

Feito por [Alexsander Torres (LeNinjaRed)](https://github.com/LeNinjaRed), estudante de Ciência de Dados, com foco em análise de dados, BI e automação.
