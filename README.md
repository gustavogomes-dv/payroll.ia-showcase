# Payroll Chatbot

Assistente de educação financeira que funciona dentro do WhatsApp. Produto em produção, com usuários reais e cobrança ativa via PIX e cartão.

Este repositório é uma vitrine técnica. O código de produção é privado por ser um produto comercial, mas os arquivos em `exemplos/` são módulos reais do sistema, publicados na íntegra, e os documentos em `docs/` explicam as decisões de arquitetura que sustentam o produto.

Site: [payrollia.com.br](https://payrollia.com.br)

## Como se parece

Conversa no WhatsApp. O usuário pergunta como está a bolsa e recebe Ibovespa, Selic, CDI, IPCA e projeções do Boletim Focus, todos buscados na hora de fontes oficiais:

![Conversa no WhatsApp com dados reais de mercado](assets/chat.png)

Landing page, com a lista de integrações de dados e pagamento que sustentam o produto:

![Landing page da Payrollia](assets/landing.png)

Painel administrativo, com receita recorrente, funil de onboarding e distribuição de perfis de investidor:

![Painel administrativo](assets/admin.png)

## O que o produto faz

O usuário salva um número, manda uma mensagem no WhatsApp e conversa com um assistente que responde dúvidas sobre investimentos. O sistema identifica o perfil de investidor por um questionário baseado nas normas da CVM, consulta dados reais de mercado (B3, Banco Central, Boletim Focus) e responde com linguagem simples. Existe um plano gratuito com limite de perguntas e planos pagos com cobrança recorrente.

## Stack

```
backend      Node.js + Express, deploy no Railway
banco        PostgreSQL (dados) + Redis (cache e sessões)
frontend     Next.js App Router, deploy na Vercel
mensageria   WhatsApp Cloud API (Meta, modo Live)
ia           Anthropic Claude (claude-sonnet-4-6)
pagamentos   AbacatePay (PIX e cartão, webhooks assinados)
dados        Brapi (B3), APIs Olinda do Banco Central, RSS InfoMoney
```

## Decisões de arquitetura

As três decisões abaixo estão documentadas em detalhe em `docs/arquitetura.md`. O resumo:

**A IA nunca faz cálculo financeiro.** Simulações de juros compostos rodam em um módulo determinístico de JavaScript puro (`exemplos/jurosCompostos.js`), coberto por bateria de testes de matemática e de parser. O modelo de linguagem recebe o resultado pronto e apenas explica. Número que chega ao usuário não pode depender de geração probabilística.

**Memória do usuário em tabela separada, com consentimento explícito.** A camada de memória (`exemplos/memoriaFinanceira.js`) só grava depois de opt-in registrado com data. O usuário apaga tudo com um comando (ESQUECER) e consulta o que está armazenado com outro (O QUE VOCÊ SABE DE MIM). A tabela é isolada com ON DELETE CASCADE, então o direito ao esquecimento da LGPD vira um DELETE de uma linha, sem efeito colateral em outras tabelas.

**Todo webhook é verificado por assinatura.** Mensagens da Meta são validadas por HMAC-SHA256 do corpo bruto contra o header X-Hub-Signature-256, com comparação em tempo constante (`exemplos/webhook-hmac.js`). Webhooks de pagamento da AbacatePay seguem o mesmo princípio. Requisição sem assinatura válida é rejeitada antes de qualquer processamento.

## Compliance como requisito de engenharia

O produto opera sob a Resolução CVM nº 20/2021 e as diretrizes da ANBIMA para educação financeira. Isso não é um parágrafo no rodapé do site: é restrição de design que aparece no código. O assistente não recomenda ativo, não prevê mercado e não inventa número. Cotações e indicadores só entram na resposta quando vêm de um bloco de dados injetado no contexto, buscado de fonte oficial no momento da pergunta. A forma como essas restrições foram implementadas está descrita em `docs/compliance.md`.

## Segurança

Camadas ativas em produção: Helmet, rate limiting por IP, CORS restrito aos domínios do produto, senha de admin com bcrypt, bloqueio por tentativas de login, sanitização de entradas (telefone e nome, incluindo defesa contra injeção de instrução via campo de nome), rotas administrativas atrás de middleware de autenticação com token em cookie httpOnly servido por um proxy no Next.js.

## Números do projeto

```
1     pessoa construindo (produto, código, infra, marketing)
3     camadas de personalização do assistente (nome, tom, memória)
29    testes automatizados nos módulos críticos (parser, cálculo, memória, fluxo)
4     integrações de dados externas (Brapi, BCB, Focus, InfoMoney)
2     meios de pagamento em produção (PIX e cartão)
```

## Autor

Gustavo Gomes.
