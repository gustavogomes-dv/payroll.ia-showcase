# Arquitetura

## Visão geral

```
WhatsApp (usuário)
      |
      v
Meta Cloud API ----webhook (HMAC-SHA256)----> Express (Railway)
                                                 |
                        +------------------------+------------------------+
                        |                        |                        |
                        v                        v                        v
                  PostgreSQL                  Redis                 Fontes externas
                  usuários, perfis,           cache de usuário,     Brapi (B3)
                  mensagens, memória,         sessões de fluxo      BCB Olinda
                  indicações                                        Boletim Focus
                        |                                           RSS InfoMoney
                        v
                  Anthropic API (Claude)
                        |
                        v
                  resposta ao usuário via Cloud API


Next.js (Vercel)
  landing page pública + painel admin
  painel fala com o backend por um proxy que injeta o token
  de admin a partir de cookie httpOnly
```

O fluxo de uma mensagem: a Meta entrega o POST no webhook, a assinatura é validada, o usuário é resolvido (Postgres com cache em Redis), a máquina de estados decide o que fazer com a mensagem e, quando a resposta exige o modelo de linguagem, o contexto é montado com dados reais de mercado antes da chamada.

## Decisão 1: cálculo financeiro fora da IA

Problema: usuários pedem simulações ("quanto rende 10 mil a 12% ao ano em 5 anos"). Modelos de linguagem erram aritmética com frequência suficiente para isso ser inaceitável num produto financeiro.

Alternativas consideradas: pedir o cálculo ao modelo com instruções de verificação; usar tool use para o modelo chamar uma calculadora; ou tirar o modelo do caminho do número por completo.

Escolha: a terceira. Um detector identifica a intenção de simulação na mensagem, um parser extrai valor, taxa e prazo (entendendo "10 mil", "12% a.a.", vírgula decimal), e um módulo determinístico faz a conta. Se faltar parâmetro, um fluxo guiado pergunta só o que falta. O modelo nunca vê a operação, só o resultado formatado.

Custo da escolha: o parser precisa cobrir as formas como brasileiros escrevem dinheiro, o que rendeu uma bateria de testes própria (casos como "10 mil" sendo lido como 10 milhões pelo sufixo "mi" casar dentro de "mil" foram encontrados e corrigidos por teste, antes de produção).

## Decisão 2: memória do usuário como tabela isolada

Problema: um assistente que lembra do usuário entre conversas é mais útil, mas guardar histórico pessoal cria obrigações de LGPD que precisam ser triviais de cumprir, não um mutirão de limpeza de dados.

Escolha: tabela `financial_memory` separada, um registro por usuário, com FK ON DELETE CASCADE. Colunas de consentimento (`consent`, `consent_at`) registram a decisão do usuário com data. Três listas JSONB guardam fatos, jornada e preferências de tom, cada uma com teto de itens para a memória não crescer sem limite.

Consequências práticas: o direito ao esquecimento é `DELETE FROM financial_memory WHERE user_id = $1`, uma linha, sem tocar em mensagens ou perfil. O direito de acesso é uma leitura formatada da mesma linha. Nada é gravado sem `consent = true`, e a extração do que vai para a memória é determinística (o código grava em pontos definidos do fluxo), nunca decidida pelo modelo, para eliminar o risco de a IA inventar um "fato" sobre o usuário.

Regra de conteúdo: o campo de tom guarda preferência de comunicação ("prefere explicações mais cuidadosas sobre dívida"), nunca rótulo clínico. Essa distinção está escrita no prompt e no código.

## Decisão 3: verificação de assinatura em todo webhook

Problema: os dois webhooks do sistema (mensagens da Meta, pagamentos da AbacatePay) são endpoints públicos. Sem verificação, qualquer um que descubra a URL injeta mensagem falsa ou confirma pagamento que não existe.

Escolha: HMAC-SHA256 do corpo bruto da requisição, comparado ao header de assinatura com `crypto.timingSafeEqual` (comparação em tempo constante, imune a timing attack). O corpo bruto é capturado por um verify callback no body parser, porque o HMAC precisa dos bytes originais, não do JSON re-serializado.

Detalhe de operação: enquanto o segredo não está configurado no ambiente, o middleware loga aviso e não bloqueia, para não derrubar o webhook num deploy incompleto. Com o segredo presente, requisição sem assinatura válida recebe 403 antes de qualquer processamento.

## Outras escolhas menores

Cache de usuário em Redis com chave por tenant e telefone, invalidado a cada mudança de plano ou contador. Máquina de estados da conversa persistida em sessão, para o fluxo sobreviver a restart do processo. Limite do plano gratuito lido de uma tabela de configuração com cache de 60 segundos em memória, para o admin ajustar sem redeploy.
