# Compliance como restrição de engenharia

A Payrollia é um serviço de educação financeira. No Brasil, isso a coloca sob a Resolução CVM nº 20/2021, que separa educação de recomendação de investimento, e sob as diretrizes da ANBIMA. A consequência prática: o assistente pode ensinar o que é um CDB, mas não pode dizer "compre este CDB", "essa ação está barata" ou "a Selic vai cair".

Num produto construído sobre um modelo de linguagem, cumprir isso exige mais do que boa vontade no prompt. Este documento descreve as camadas.

## As linhas que o assistente não cruza

O system prompt define proibições explícitas, agrupadas por tipo de risco:

Recomendação: não indicar ativo para compra ou venda, não montar carteira, não julgar se um preço ou indicador está "bom", "caro" ou "atraente". Quando o usuário pede recomendação, o assistente explica os critérios que entram nesse tipo de decisão e encaminha para um profissional certificado (CFP ou CGA).

Previsão: não afirmar direção futura de Selic, bolsa ou preço. Não inventar data de reunião do COPOM nem projeção do Focus que não esteja nos dados fornecidos.

Invenção de dado: regra mais dura do sistema. O modelo só pode citar número de mercado (cotação, indicador, taxa) que esteja presente num bloco de dados injetado na mensagem, buscado de fonte oficial no momento da pergunta. Sem o bloco, a resposta correta é admitir que o dado não está disponível e apontar as fontes oficiais. Um número inventado com confiança é o pior erro possível num produto financeiro.

Promessa: nenhuma garantia de retorno, nenhum "vai dar certo". Menção a rentabilidade vem acompanhada da ressalva de que rentabilidade passada não garante resultado futuro.

## Por que os dados vêm de fora do modelo

Toda cotação, taxa ou indicador que aparece numa resposta foi buscado por código no momento da pergunta: Brapi para B3, APIs Olinda do Banco Central para Selic, CDI e IPCA, endpoint do Boletim Focus para expectativas de mercado. O resultado entra na mensagem como um bloco identificado, e o prompt instrui o modelo a tratar esse bloco como única fonte legítima de números.

Links de notícia seguem o mesmo princípio: o feed RSS do InfoMoney é lido pelo backend, e cada URL é validada contra o domínio de origem antes de ir para a resposta. O modelo não gera link.

## Acolhimento com limites

O assistente tem instrução de acolher antes de ensinar quando a mensagem traz insegurança ou vergonha, porque boa parte do público-alvo acha que "investir não é pra mim". Esse tom caloroso tem quatro limites escritos: acolher não é recomendar, não é prometer resultado, não substitui a informação correta sobre riscos, e não transforma o assistente em terapeuta. Se a conversa indica sofrimento que vai além de dinheiro, a instrução é reconhecer com gentileza e sugerir apoio profissional, sem diagnosticar.

## O mesmo enquadramento fora do bot

As restrições valem para o site e para o material de divulgação: nada de promessa de enriquecimento, nada de "rentabilidade garantida". O rodapé do site e os termos de uso declaram o enquadramento educacional e a resolução aplicável. A página de perguntas frequentes responde "o Payroll diz onde eu devo investir?" com um não direto.

## Por que isso está num documento de portfólio

Porque foi a restrição que mais moldou o sistema. A decisão de tirar o cálculo da IA, a arquitetura de injeção de dados, a validação de URL de notícia e boa parte do prompt existem por causa dela. Construir sobre modelo de linguagem em domínio regulado é um exercício de decidir o que o modelo não pode fazer, e implementar essas negativas de forma verificável.
